//#region node_modules/.nitro/vite/services/ssr/assets/_tanstack-start-manifest_v-BHOz3bQC.js
var tsrStartManifest = () => ({ routes: {
	__root__: {
		filePath: "/workspace/src/routes/__root.tsx",
		children: [
			"/",
			"/about",
			"/settings",
			"/wallet/$owner"
		],
		preloads: ["/assets/index-BJ5zhhXL.js"],
		scripts: [{ attrs: {
			type: "module",
			async: !0,
			src: "/assets/index-BJ5zhhXL.js"
		} }]
	},
	"/": {
		filePath: "/workspace/src/routes/index.tsx",
		children: void 0,
		preloads: [
			"/assets/routes-DEmtdkPU.js",
			"/assets/shell-DSqchpC-.js",
			"/assets/signal-card-uFHTDer_.js"
		]
	},
	"/about": {
		filePath: "/workspace/src/routes/about.tsx",
		children: void 0,
		preloads: ["/assets/about-58lgpHE_.js", "/assets/shell-DSqchpC-.js"]
	},
	"/settings": {
		filePath: "/workspace/src/routes/settings.tsx",
		children: void 0,
		preloads: ["/assets/settings-Cd4Jojye.js", "/assets/shell-DSqchpC-.js"]
	},
	"/wallet/$owner": {
		filePath: "/workspace/src/routes/wallet.$owner.tsx",
		children: void 0,
		preloads: [
			"/assets/wallet._owner-Cny33zh4.js",
			"/assets/shell-DSqchpC-.js",
			"/assets/signal-card-uFHTDer_.js"
		]
	}
} });
//#endregion
export { tsrStartManifest };
