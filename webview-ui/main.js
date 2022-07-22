const vscode = acquireVsCodeApi();

window.addEventListener("load", main);
console.log('ok', event);


function main() {
  console.log('main', event);

  // const howdyButton = document.getElementById("howdy");
  // howdyButton.addEventListener("click", handleHowdyClick);

  // Handle the message inside the webview
  window.addEventListener('message', event => {
    console.log(' on message:', event);

    const { type, payload } = event?.data ?? {};
    switch (type) {
        case 'MSG_SHOW_TRANSIFY_KEYS_VIEW':
          const selectedText = payload || '';
          updateTransifyKeyInputValue(selectedText);
          break;
        case 'MSG_GET_TRANSIFY_KEYS':
          const { loading, transifyMap } = payload;
          updateTransifyMap(loading, transifyMap);
          break;
    }
  });

  const $addTransifySubmitBtn = document.getElementById('add-transify-submit');
  if ($addTransifySubmitBtn) {
    $addTransifySubmitBtn.addEventListener('click', submitAddTransifyKeys);
  }
}

// function handleHowdyClick() {
//   vscode.postMessage({
//     command: "hello",
//     text: "Hey there partner! 🤠",
//   });
// }

function updateTransifyKeyInputValue(selectedText) {
  const $addTransifyKeyInput = document.getElementById('add-transify-key-input');
  const $addTransifyContentInput = document.getElementById('add-transify-content-input');
  if ($addTransifyKeyInput && $addTransifyContentInput) {
    $addTransifyKeyInput.setAttribute('value', selectedText);
    $addTransifyContentInput.setAttribute('value', selectedText);
  }
}

function submitAddTransifyKeys() {
  const $addTransifyResourceInput = document.getElementById('add-resource-input');
  const $addTransifyKeyInput = document.getElementById('add-transify-key-input');
  const $addTransifyContentInput = document.getElementById('add-transify-content-input');

  const resource = $addTransifyResourceInput.value;
  const key = $addTransifyKeyInput.value;
  const content = $addTransifyContentInput.value;

  console.log('to post:', resource, key, content);
  vscode.postMessage({ type: 'MSG_WB_ADD_TRANSIFY_KEYS', payload: {
    key,
    content,
    resource,
  }});
}

function updateTransifyMap(loading, transifyMap) {
  if (loading) {
    transifyMapField.setAttribute('value', '');
    return;
  }
  const transifyMapField = document.getElementById('transifyMapField');
  if (!transifyMapField) {
    return;
  }
  const val = JSON.stringify(transifyMap, null, 4);
  transifyMapField.setAttribute('value', val);
}