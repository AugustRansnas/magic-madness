const { getDefaultConfig } = require("expo/metro-config");

module.exports = (() => {
    const config = getDefaultConfig(__dirname);

    const { transformer, resolver } = config;

    config.transformer = {
        ...transformer,
        babelTransformerPath: require.resolve("react-native-svg-transformer"),
    };
    const resolveThree = require.resolve("three");

    config.resolver = {
        ...resolver,
        resolveRequest(context, moduleName, platform) {
            // Expo and Fiber also import this package through CommonJS. Reuse
            // that entry for app imports to keep one set of Three.js classes.
            if (moduleName === "three") {
                return {type: "sourceFile", filePath: resolveThree};
            }
            const resolve = resolver.resolveRequest ?? context.resolveRequest;
            return resolve(context, moduleName, platform);
        },
        assetExts: [...resolver.assetExts.filter((ext) => ext !== "svg"), 'glb', 'gltf', 'png', 'jpg'],
        sourceExts: [...resolver.sourceExts, "svg", 'js', 'jsx', 'json', 'ts', 'tsx', 'cjs'],
    };

    return config;
})();