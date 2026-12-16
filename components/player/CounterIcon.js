import React, {useContext} from "react";
import {Image} from "react-native";
import {ExoTextColor} from "../buildingblocks/ExoText";

const icons = {
    poison: require("../../assets/counter-poison.png"),
    energy: require("../../assets/counter-energy.png"),
    experience: require("../../assets/counter-experience.png"),
};

export default function CounterIcon({counterKey}) {
    const textColor = useContext(ExoTextColor);
    return (
        <Image accessible={false} importantForAccessibility="no" source={icons[counterKey]}
            resizeMode="contain" fadeDuration={0} style={{width: 18, height: 18, tintColor: textColor ?? "#e1eef2"}}/>
    );
}
