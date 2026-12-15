import React, {createContext, useContext, useEffect, useLayoutEffect, useRef, useState} from "react";
import {AppState, Platform} from "react-native";
import {File, Paths} from "expo-file-system";
import {billingAvailable, products, usePremiumBilling} from "./billing";

const day = 24 * 60 * 60 * 1000;
const previewLength = 30 * day;
const preferences = new File(Paths.document, "premium-v1.json");
const localPreview = (billingAvailable && Platform.OS === "android") ||
    (__DEV__ && !billingAvailable && Platform.OS !== "web");
const PremiumContext = createContext(null);

function readPreferences() {
    try {
        const saved = JSON.parse(preferences.textSync());
        return {
            animated: saved.animated === true,
            localTrialStartedAt: Number.isSafeInteger(saved.localTrialStartedAt) &&
                saved.localTrialStartedAt > 0 ? saved.localTrialStartedAt : null,
        };
    } catch {
        return {animated: true, localTrialStartedAt: null};
    }
}

export function PremiumProvider({children}) {
    const billing = usePremiumBilling();
    const [saved, setSaved] = useState(readPreferences);
    const [now, setNow] = useState(Date.now);
    const [holdLook, setHoldLook] = useState(false);
    const [notice, setNotice] = useState("");
    const wasPreviewing = useRef(false);

    const trialStartedAt = localPreview ? saved.localTrialStartedAt : billing.trialStartedAt;
    const trialEndsAt = trialStartedAt ? trialStartedAt + previewLength : null;
    const daysLeft = trialEndsAt ? Math.max(0, Math.ceil((trialEndsAt - now) / day)) : 0;
    const previewing = daysLeft > 0;
    const hasAccess = billing.owned || previewing;
    const animated = saved.animated && (hasAccess || holdLook);

    useLayoutEffect(() => {
        if (wasPreviewing.current && !previewing && !billing.owned && saved.animated &&
            trialEndsAt && trialEndsAt <= now) {
            setHoldLook(true);
        }
        wasPreviewing.current = previewing;
    }, [previewing, billing.owned, saved.animated, trialEndsAt, now]);

    useEffect(() => {
        const subscription = AppState.addEventListener("change", state => {
            if (state === "active") setNow(Date.now());
        });
        return () => subscription.remove();
    }, []);

    useEffect(() => {
        if (!previewing) return;
        const nextDay = trialEndsAt - (daysLeft - 1) * day;
        const timer = setTimeout(() => setNow(Date.now()), Math.max(0, nextDay - Date.now()));
        return () => clearTimeout(timer);
    }, [previewing, daysLeft, trialEndsAt, now]);

    function save(next) {
        try {
            if (!preferences.exists) preferences.create();
            preferences.writeSync(JSON.stringify(next));
            setSaved(next);
            setNotice("");
        } catch {
            setNotice("Couldn’t save your Premium settings. Please try again.");
        }
    }

    function startPreview() {
        if (trialStartedAt || billing.owned) return;
        if (localPreview) {
            const startedAt = Date.now();
            setNow(startedAt);
            save({...saved, animated: true, localTrialStartedAt: startedAt});
        } else {
            setNow(Date.now());
            billing.purchase(products.trial);
        }
    }

    function finishGame() {
        const time = Date.now();
        if (trialEndsAt && trialEndsAt <= time) wasPreviewing.current = false;
        setNow(time);
        setHoldLook(false);
    }

    return <PremiumContext.Provider value={{
        ...billing, animated, hasAccess, daysLeft, trialStartedAt, holdLook,
        canStartPreview: localPreview || Boolean(billing.catalog[products.trial] && billing.catalog[products.unlock]),
        canUseStore: billingAvailable, notice, startPreview,
        setAnimated: enabled => save({...saved, animated: enabled}),
        finishGame,
    }}>{children}</PremiumContext.Provider>;
}

export function usePremium() {
    return useContext(PremiumContext);
}
