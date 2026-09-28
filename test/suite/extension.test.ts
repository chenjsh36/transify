import * as assert from 'assert';

// You can import and use all API from the 'vscode' module
// as well as import your extension to test it
import * as vscode from 'vscode';
import { TransifyProvider } from '../../src/transify/transifyProvider';
// import * as myExtension from '../../extension';

suite('Extension Test Suite', () => {
	vscode.window.showInformationMessage('Start all tests.');

	test('activates on startup without enabling local cache by default', () => {
		const extension = vscode.extensions.getExtension('litou.transify-v2');

		assert.ok(extension, 'Transify extension should be available in the test host');
		assert.ok(
			extension.packageJSON.activationEvents.includes('onStartupFinished'),
			'Transify should activate after workspace startup'
		);

		const commandActivationEvents = extension.packageJSON.activationEvents.filter(
			(event: string) => event.startsWith('onCommand:')
		);
		for (const { command } of extension.packageJSON.contributes.commands) {
			assert.ok(
				commandActivationEvents.includes(`onCommand:${command}`),
				`Command ${command} should activate Transify when invoked`
			);
		}

		const localCacheConfig = vscode.workspace
			.getConfiguration('transify')
			.inspect<boolean>('enableLocalCache');
		assert.strictEqual(localCacheConfig?.defaultValue, false);
	});

	test('does not initialize translations when constructing the provider', async () => {
		const originalInitTransify = TransifyProvider.prototype.initTransify;
		let initCalled = false;
		TransifyProvider.prototype.initTransify = async function () {
			initCalled = true;
			return {
				success: true,
				errorMessage: '',
				transifyMap: this.transifyMap,
			};
		};

		try {
			new TransifyProvider();
			assert.strictEqual(initCalled, false);
		} finally {
			TransifyProvider.prototype.initTransify = originalInitTransify;
		}
	});

	test('loads startup translations without writing or repairing cache files', async () => {
		const provider = new TransifyProvider() as any;
		let resourceCacheWritten = false;
		let collectionCacheWritten = false;
		let resourceMetaRepairEnabled: boolean | undefined;
		let collectionMetaRepairEnabled: boolean | undefined;

		provider.getTranslatorConfig = async () => {
			provider.currentTranslatorConfig = {
				resources: ['resource-id'],
				lazyResources: [],
				collections: [],
				lazyCollections: [],
				utmCollections: ['collection-id'],
				utmLazyCollections: [],
			};
		};
		provider.localCache = {
			readResourceCaches: async (
				_resourceIds: string[],
				_language: string,
				repairMeta: boolean
			) => {
				resourceMetaRepairEnabled = repairMeta;
				return { 'resource-id': { status: 'missing' } };
			},
			readCollectionCaches: async (
				_collectionIds: string[],
				_language: string,
				repairMeta: boolean
			) => {
				collectionMetaRepairEnabled = repairMeta;
				return { 'collection-id': { status: 'missing' } };
			},
			writeResourceCaches: async () => {
				resourceCacheWritten = true;
			},
			writeCollectionCaches: async () => {
				collectionCacheWritten = true;
			},
		};
		provider.fetchRemoteResources = async () => ({
			parsedResources: { 'resource-id': { key: 'resource value' } },
			errorMessage: '',
		});
		provider.fetchRemoteCollections = async () => ({
			parsedCollections: { 'collection-id': { key: 'collection value' } },
			errorMessage: '',
		});

		const result = await provider.initTransifyForStartup();

		assert.strictEqual(result.success, true);
		assert.strictEqual(resourceMetaRepairEnabled, false);
		assert.strictEqual(collectionMetaRepairEnabled, false);
		assert.strictEqual(resourceCacheWritten, false);
		assert.strictEqual(collectionCacheWritten, false);
		assert.strictEqual(result.transifyMap.resource['resource-id'].key, 'resource value');
		assert.strictEqual(result.transifyMap.collection['collection-id'].key, 'collection value');
	});

	test('Sample test', () => {
		assert.strictEqual(-1, [1, 2, 3].indexOf(5));
		assert.strictEqual(-1, [1, 2, 3].indexOf(0));
	});
});
