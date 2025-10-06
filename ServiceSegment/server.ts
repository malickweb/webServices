import schedule from 'node-schedule';
import ObtainData from './controllers/obtainData';

class Segment {
    constructor() {}
    async init() {
        const obtainData = await new ObtainData().init();
        console.log('obtainData', obtainData);
    }
}
const segment = new Segment();
segment.init();

schedule.scheduleJob('0 * * * *', async () => {
    console.log(`[RETRY] ${new Date(Date.now())}`);
    const obtainData = await new ObtainData().init();
    console.log('RETRY', obtainData);
});
