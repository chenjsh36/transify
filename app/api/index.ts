export const apiUrl = `https://randomuser.me/api/?gender=mail`;

type PostMessageResponse = {
  success: boolean;
  errorMessage: string;
  [key: string]: any;
};

// req 唯一 id
let reqId = 1;
const timeout = 30 * 1000;

const reqPromiseMap: {
  [reqId: string]: (response: PostMessageResponse) => void;
} = {};

export function postMessage<T = Message>(params: T): Promise<PostMessageResponse> {
  const { type, payload } = params as unknown as Message;
  const newReqId = `${type}-${reqId++}`;
  const promiseCallback: Promise<PostMessageResponse> = new Promise(resolve => {
    reqPromiseMap[newReqId] = (res: PostMessageResponse) => {
      clearTimeout(handler);
      resolve(res);
    };

    vscode.postMessage({
      reqId: newReqId,
      type,
      payload,
    });

    // 超时清空
    const handler = setTimeout(() => {
      if (reqPromiseMap[newReqId]) {
        delete reqPromiseMap[newReqId];
        const timeoutRes: PostMessageResponse = {
          success: false,
          errorMessage: `Request [${newReqId}] time out !`,
        };
        resolve(timeoutRes);
      }
    }, timeout);
  });
  return promiseCallback;
}

export function listenMessage(event: MessageEvent<Message>) {
  const { reqId, payload } = event.data;
  if (reqId && reqPromiseMap[reqId]) {
    reqPromiseMap[reqId](payload);
    delete reqPromiseMap[reqId];
    return;
  }
  if (reqId) {
    console.error(`ReqId ${reqId} already resolve or time out`);
  }
}
