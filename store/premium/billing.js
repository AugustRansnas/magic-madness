import {useCallback, useEffect, useRef, useState} from "react";
import {AppState, Platform} from "react-native";
import {requireOptionalNativeModule} from "expo";
import * as IAP from "expo-iap";

export const products = {
    unlock: "magic_madness_premium",
    trial: "magic_madness_trial_30",
    tip: "magic_madness_tip",
};

const isIOS = Platform.OS === "ios";
const productIds = [products.unlock, products.tip, ...(isIOS ? [products.trial] : [])];
export const billingAvailable = (isIOS || Platform.OS === "android") &&
    Boolean(requireOptionalNativeModule("ExpoIap"));

const hasProduct = (purchase, id) => purchase.productId === id || purchase.ids?.includes(id);
const isPurchased = purchase => purchase.purchaseState === "purchased" && !purchase.revocationDateIOS;
const trialDate = purchase => purchase.originalTransactionDateIOS || purchase.transactionDate;

export function usePremiumBilling() {
    const [catalog, setCatalog] = useState({});
    const [ownership, setOwnership] = useState({owned: false, trialStartedAt: null, pending: false});
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const connection = useRef(null);
    const operation = useRef(false);
    const updates = useRef(0);
    const reads = useRef(0);
    const finishing = useRef(new Map());

    const connect = useCallback(() => {
        if (!connection.current) {
            connection.current = IAP.initConnection().then(connected => {
                if (!connected) throw new Error("Store connection unavailable");
            }).catch(error => {
                connection.current = null;
                throw error;
            });
        }
        return connection.current;
    }, []);

    const finish = useCallback(async purchase => {
        const isConsumable = hasProduct(purchase, products.tip);
        if (!isIOS && !isConsumable && purchase.isAcknowledgedAndroid) return;
        const id = purchase.purchaseToken || purchase.id;
        let task = finishing.current.get(id);
        if (!task) {
            task = IAP.finishTransaction({purchase, isConsumable});
            finishing.current.set(id, task);
        }
        try {
            await task;
        } catch {
            // The store will return unfinished purchases again on the next refresh.
            finishing.current.delete(id);
            throw new Error("Store could not finish the transaction");
        }
    }, []);

    const receive = useCallback(async purchase => {
        if (!productIds.some(id => hasProduct(purchase, id))) return;
        updates.current++;
        if (purchase.purchaseState === "pending") {
            if (hasProduct(purchase, products.unlock)) {
                setOwnership(current => ({...current, pending: true}));
            }
            setMessage("The store is waiting for payment approval.");
            return;
        }
        if (!isPurchased(purchase)) return;
        const unlock = hasProduct(purchase, products.unlock);
        const trial = hasProduct(purchase, products.trial);
        if (unlock || trial) {
            setOwnership(current => ({
                owned: current.owned || unlock,
                trialStartedAt: trial ? trialDate(purchase) : current.trialStartedAt,
                pending: !unlock && current.pending,
            }));
        }
        await finish(purchase);
        setMessage(unlock ? "Premium unlocked." : trial ? "" : "Thank you for supporting Magic Madness.");
    }, [finish]);

    const refresh = useCallback(async () => {
        const read = ++reads.current;
        await connect();
        const version = updates.current;
        const purchases = await IAP.getAvailablePurchases({onlyIncludeActiveItemsIOS: true});
        if (read !== reads.current || version !== updates.current) return null;
        const completed = purchases.filter(isPurchased);
        const trial = completed.find(purchase => hasProduct(purchase, products.trial));
        const result = {
            owned: completed.some(purchase => hasProduct(purchase, products.unlock)),
            trialStartedAt: trial ? trialDate(trial) : null,
            pending: purchases.some(purchase =>
                hasProduct(purchase, products.unlock) && purchase.purchaseState === "pending"),
        };
        setOwnership(result);

        // Finished StoreKit purchases are already active entitlements. Its unfinished
        // transactions can also include consumable tips, which are absent from entitlements.
        const unfinished = isIOS ? await IAP.getPendingTransactionsIOS() : completed;
        await Promise.all(unfinished
            .filter(purchase => isPurchased(purchase) && productIds.some(id => hasProduct(purchase, id)))
            .map(finish));
        return result;
    }, [connect, finish]);

    const loadCatalog = useCallback(async () => {
        await connect();
        const items = await IAP.fetchProducts({skus: productIds, type: "in-app"});
        setCatalog(Object.fromEntries((items ?? []).map(item => [item.id, item])));
    }, [connect]);

    const reportError = useCallback(error => {
        if (IAP.isUserCancelledError(error)) return;
        if (error?.code === IAP.ErrorCode.Pending || error?.code === IAP.ErrorCode.DeferredPayment) {
            setMessage("The store is waiting for payment approval.");
        } else if (error?.code === IAP.ErrorCode.AlreadyOwned) {
            refresh().catch(() => setMessage("Could not check your purchases. Try Restore purchases."));
        } else {
            connection.current = null;
            setMessage("The store couldn’t complete that request. Please try again.");
        }
    }, [refresh]);

    useEffect(() => {
        if (!billingAvailable) return;
        const purchaseListener = IAP.purchaseUpdatedListener(purchase => receive(purchase).catch(reportError));
        const errorListener = IAP.purchaseErrorListener(reportError);

        function updateFromStore() {
            loadCatalog().catch(() => {});
            refresh().catch(() => {});
        }

        updateFromStore();
        const appListener = AppState.addEventListener("change", state => {
            if (state === "active") updateFromStore();
        });
        return () => {
            purchaseListener.remove();
            errorListener.remove();
            appListener.remove();
            IAP.endConnection().catch(() => {});
            connection.current = null;
        };
    }, [loadCatalog, receive, refresh, reportError]);

    async function run(task) {
        if (!billingAvailable || operation.current) return;
        operation.current = true;
        setBusy(true);
        setMessage("");
        try {
            await connect();
            await task();
        } catch (error) {
            reportError(error);
        } finally {
            operation.current = false;
            setBusy(false);
        }
    }

    function purchase(id) {
        return run(async () => {
            await IAP.requestPurchase({
                type: "in-app",
                request: isIOS ? {apple: {sku: id}} : {google: {skus: [id]}},
            });
        });
    }

    function restore() {
        return run(async () => {
            if (isIOS && !(await IAP.syncIOS())) return;
            const result = await refresh();
            if (result?.owned) setMessage("Premium restored.");
            else if (result?.trialStartedAt) setMessage("Preview history restored.");
            else if (result) setMessage("No restorable purchases found on this store account.");
        });
    }

    function redeem() {
        return run(async () => {
            const purchase = await IAP.openRedeemOfferCode();
            if (purchase) await receive(purchase);
            else await refresh();
        });
    }

    function reload() {
        return run(loadCatalog);
    }

    return {catalog, ...ownership, busy, message, purchase, restore, redeem, loadCatalog, reload};
}
