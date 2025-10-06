import fs from 'fs';
import express, { Application, Request, Response } from 'express';
import schedule from 'node-schedule';
import FileProcessing from './component/fileProcessing';
const app: Application = express();

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
const fileProcessing = new FileProcessing();
fileProcessing.processLineByLine();

app.get('/#########/optin/user/:user', async (request: Request, response: Response) => {
    try {
        const passwords = '########';
        const user = request?.params?.user;
        const infoOptin = request?.query;
        const password = request?.query?.password;

        if (password && password === passwords) {
            const path = `./FILES/SAVES/export-0.csv`;
            if (!fs.existsSync(path)) response.status(400).end(`NO FILES`);
            const buffer = fs.readFileSync(path);
            response.header('Content-Type', 'application/csv');
            return response.status(200).end(buffer);
        }

        if (!user) return response.status(403).end(`WS No-User`);
        const now = new Date();
        const minutes = now.getMinutes() < 10 ? `0${now.getMinutes()}` : now.getMinutes();
        const hours = now.getHours() < 10 ? `0${now.getHours()}` : now.getHours();
        const hoursAndMinutes = hours + ':' + minutes;
        const dateString = new Date().toLocaleDateString();

        const result = await fileProcessing.readData(user, infoOptin, { dateString: dateString, timeString: hoursAndMinutes });
        return response.status(200).json(result);
    } catch (error) {
        console.log(`Error GET/ : ${error}`);
        response.status(400).end('<h1>Error WS</h1>');
    }
}).listen(1638);

schedule.scheduleJob('0 18 * * 1', () => {
    console.log(`[RETRY] ${new Date(Date.now())}`);
    fileProcessing.processLineByLine();
});
