// Wrangler ships its remote binding Worker as JavaScript without declarations.
declare module "*/wrangler/wrangler-dist/ProxyServerWorker.js" {
	const proxy: {
		fetch(request: Request, env: object): Promise<Response>;
	};
	export default proxy;
}
