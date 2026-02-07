import { setVolume, getVolume, main, wait } from '../src/tools/managevolume.js';

async function testVolume() {
    console.log('Testing Volume Control...');

    try {
        console.log('1. Getting current volume...');
        const current = await getVolume();
        console.log('Current Volume:', current);

        console.log('2. Setting volume to 50%...');
        const result = await setVolume({ level: 50 });
        console.log('Set Result:', result);

        console.log('3. Verifying volume is 50%...');
        const newVol = await getVolume();
        console.log('New Volume:', newVol);

        if (newVol.level === 50) {
            console.log('✅ Volume test PASSED (set/get)');
        } else {
            console.log('❌ Volume test FAILED: Expected 50, got ' + newVol.level);
        }

        console.log('4. Increasing volume (legacy using manageVolume)...');
        await main({ action: 'increase', value: 10 });
        const increasedVol = await getVolume();
        console.log('Increased Volume:', increasedVol);

        console.log('5. Decreasing volume (legacy using manageVolume)...');
        await main({ action: 'decrease', value: 10 });
        const decreasedVol = await getVolume();
        console.log('Decreased Volume:', decreasedVol);

        await wait({ duration: 1 });
        console.log('✅ Volume tests completed');

    } catch (error) {

        console.error('❌ Test failed with error:', error);
    }
}

testVolume();
