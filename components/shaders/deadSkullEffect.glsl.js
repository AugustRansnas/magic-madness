export const deadSkullEffectGLSL = `
    int getPlayerIdForUV(vec2 uv) {
        if (uNumPlayers == 2) {
            return uv.y >= 0.5 ? 1 : 2;
        }
        if (uNumPlayers == 3) {
            if (uv.y >= 0.5) return uv.x < 0.5 ? 1 : 2;
            return 3;
        }
        if (uNumPlayers == 4) {
            if (uv.y >= 0.5) return uv.x < 0.5 ? 1 : 2;
            return uv.x < 0.5 ? 3 : 4;
        }
        if (uNumPlayers == 5) {
            if (uv.y >= 0.65) return uv.x < 0.5 ? 1 : 2;
            if (uv.y >= 0.30) return uv.x < 0.5 ? 3 : 4;
            return 5;
        }
        if (uNumPlayers == 6) {
            if (uv.y >= 0.80) return 1;
            if (uv.y >= 0.50) return uv.x < 0.5 ? 2 : 3;
            if (uv.y >= 0.20) return uv.x < 0.5 ? 4 : 5;
            return 6;
        }
        return 1;
    }

    vec4 getPlayerBounds(int playerId) {
        if (uNumPlayers == 2) {
            if (playerId == 1) return vec4(0.0, 0.5, 1.0, 1.0);
            return vec4(0.0, 0.0, 1.0, 0.5);
        }
        if (uNumPlayers == 3) {
            if (playerId == 1) return vec4(0.0, 0.5, 0.5, 1.0);
            if (playerId == 2) return vec4(0.5, 0.5, 1.0, 1.0);
            return vec4(0.0, 0.0, 1.0, 0.5);
        }
        if (uNumPlayers == 4) {
            if (playerId == 1) return vec4(0.0, 0.5, 0.5, 1.0);
            if (playerId == 2) return vec4(0.5, 0.5, 1.0, 1.0);
            if (playerId == 3) return vec4(0.0, 0.0, 0.5, 0.5);
            return vec4(0.5, 0.0, 1.0, 0.5);
        }
        if (uNumPlayers == 5) {
            if (playerId == 1) return vec4(0.0, 0.65, 0.5, 1.0);
            if (playerId == 2) return vec4(0.5, 0.65, 1.0, 1.0);
            if (playerId == 3) return vec4(0.0, 0.30, 0.5, 0.65);
            if (playerId == 4) return vec4(0.5, 0.30, 1.0, 0.65);
            return vec4(0.0, 0.0, 1.0, 0.30);
        }
        if (uNumPlayers == 6) {
            if (playerId == 1) return vec4(0.0, 0.80, 1.0, 1.0);
            if (playerId == 2) return vec4(0.0, 0.50, 0.5, 0.80);
            if (playerId == 3) return vec4(0.5, 0.50, 1.0, 0.80);
            if (playerId == 4) return vec4(0.0, 0.20, 0.5, 0.50);
            if (playerId == 5) return vec4(0.5, 0.20, 1.0, 0.50);
            return vec4(0.0, 0.0, 1.0, 0.20);
        }
        return vec4(0.0, 0.0, 1.0, 1.0);
    }

    float getDeadFlag(int playerId) {
        if (playerId == 1) return uDeadFlags[0];
        if (playerId == 2) return uDeadFlags[1];
        if (playerId == 3) return uDeadFlags[2];
        if (playerId == 4) return uDeadFlags[3];
        if (playerId == 5) return uDeadFlags[4];
        if (playerId == 6) return uDeadFlags[5];
        return 0.0;
    }

    vec3 applyDeadSeatVignette(vec3 color, vec2 uv) {
        int playerId = getPlayerIdForUV(uv);
        if (getDeadFlag(playerId) <= 0.5) return color;

        vec4 bounds = getPlayerBounds(playerId);
        vec2 tileUV = (uv - bounds.xy) / (bounds.zw - bounds.xy);
        float vignette = 1.0 - smoothstep(0.30, 0.85, length((tileUV - 0.5) * vec2(1.0, 1.2)));
        return mix(color, color * 0.06, 0.76 * vignette);
    }
`;
