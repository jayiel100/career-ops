// epub.js ships partial/loose types. We use the library through `any`, so a
// minimal module declaration keeps the type-checker happy without pinning to a
// specific (and often outdated) upstream definition.
declare module 'epubjs' {
	const ePub: any;
	export default ePub;
}
