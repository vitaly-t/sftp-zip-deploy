import type SftpClient from 'ssh2-sftp-client';

/**
 * Executes SSH2 command.
 *
 * @internal
 */
export function executeCommand(sftp: SftpClient, cmd: string, output: (err?: Buffer, std?: Buffer) => void): Promise<void> {
    return new Promise((resolve, reject) => {
        sftp.client.exec(cmd, (err, stream) => {
            if (err) {
                return reject(err);
            }
            const removeListeners = () => {
                stream.off('close', onClose);
                stream.off('error', onError);
                stream.off('data', onData);
                stream.stderr.off('error', onError);
                stream.stderr.off('data', onErrorData);
            };
            const onError = (err: any) => {
                removeListeners();
                reject(err);
            };
            const onClose = (code: number | null) => {
                removeListeners();
                switch (code) {
                    case 0:
                        resolve();
                        break;
                    case null:
                        reject(new Error(`Command "${cmd}" terminated abnormally`));
                        break;
                    default:
                        reject(new Error(`Command "${cmd}" exited with code ${code}`));
                        break;
                }
            };
            stream.once('close', onClose);
            stream.once('error', onError);
            stream.stderr.once('error', onError);
            const onData = (chunk: Buffer) => {
                output(undefined, chunk);
            };
            const onErrorData = (chunk: Buffer) => {
                output(chunk, undefined);
            };
            stream.on('data', onData);
            stream.stderr.on('data', onErrorData);
        });
    });
}

/**
 * Fixes Windows paths, by replacing every '\\' with '/'
 *
 * @internal
 */
export function fixWindowsPath(path: string): string {
    return path.replace(/\\/g, '/');
}
