import React from "react";
import {StatusBar, StyleSheet, View} from "react-native";
import * as SplashScreen from "expo-splash-screen";
import {Exo_400Regular, useFonts} from "@expo-google-fonts/exo";
import {StateProvider} from "./store/store";
import {PremiumProvider} from "./store/premium/PremiumProvider";
import MainBoard from "./components/MainBoard";

SplashScreen.preventAutoHideAsync();

export default function App() {
    const [loaded, error] = useFonts({Exo_400Regular});
    if (!loaded && !error) return null;
    return (
        <View style={styles.container} onLayout={() => SplashScreen.hideAsync()}>
            <StateProvider>
                <PremiumProvider>
                    <MainBoard/>
                </PremiumProvider>
            </StateProvider>
            <StatusBar hidden/>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {flex: 1, backgroundColor: "#191c22"}
});
