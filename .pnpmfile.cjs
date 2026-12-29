// TypeScript 7 ships no JS compiler API. Tools that call it (unplugin-dts,
// cosmiconfig, ...) would resolve their `typescript` peer to the root 7.x, so
// give them a real dependency on the 6.x API instead.
const TS6 = '6.0.3';

function readPackage(pkg) {
	if (!pkg.peerDependencies?.typescript) {
		return pkg;
	}

	delete pkg.peerDependencies.typescript;
	delete pkg.peerDependenciesMeta?.typescript;
	pkg.dependencies = { ...pkg.dependencies, typescript: TS6 };

	return pkg;
}

module.exports = { hooks: { readPackage } };
