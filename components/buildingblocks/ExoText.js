import React, {createContext, useContext} from "react";
import {Text} from "react-native";

export const ExoTextColor = createContext(null);

export default function ExoText({children, style}) {
    const color = useContext(ExoTextColor);
    return (
        <Text style={[style,
            {
                fontFamily: "Exo_400Regular",
                color: color ?? "white",
                textShadowColor: color ? "rgba(255, 255, 255, 0.65)" : "rgba(0, 0, 0, 0.75)",
                textShadowOffset: {width: -1, height: 1},
                textShadowRadius: 10
            }
        ]}>
            {children}
        </Text>
    );
}
