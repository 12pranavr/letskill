import { getRecentDownloads, getDownloadsPath, getCurrentDirectory, fileExists } from '../src/tools/registry.js';

async function verifyWrappers() {
    console.log('🧪 Verifying Tool Wrappers in Registry');
    console.log('======================================');

    try {
        // Test getRecentDownloads
        console.log('\n📝 Test 1: getRecentDownloads');
        const downloads = await getRecentDownloads({ limit: 1 });
        console.log('Result keys:', Object.keys(downloads));
        if (downloads.success === true) console.log('✅ getRecentDownloads has success: true');
        else console.error('❌ getRecentDownloads missing success flag', downloads);

        // Test getDownloadsPath
        console.log('\n📝 Test 2: getDownloadsPath');
        const dlPath = getDownloadsPath();
        console.log('Result keys:', Object.keys(dlPath));
        if (dlPath.success === true) console.log('✅ getDownloadsPath has success: true');
        else console.error('❌ getDownloadsPath missing success flag', dlPath);

        // Test getCurrentDirectory
        console.log('\n📝 Test 3: getCurrentDirectory');
        const cwd = getCurrentDirectory();
        if (cwd.success === true) console.log('✅ getCurrentDirectory has success: true');

        // Test fileExists
        console.log('\n📝 Test 4: fileExists');
        const exists = await fileExists({ path: './package.json' });
        if (exists.success === true) console.log('✅ fileExists has success: true');

    } catch (e) {
        console.error('❌ Verification Failed with Error:', e);
    }
}

verifyWrappers();
