const { contextBridge, ipcRenderer } = require('electron');
const inv = (ch) => (...a) => ipcRenderer.invoke(ch, ...a);
contextBridge.exposeInMainWorld('api', {
  getState: inv('state:get'), saveSettings: inv('settings:save'), chooseRoot: inv('root:choose'),
  nextNumber: inv('number:next'), peekNumber: inv('number:peek'),
  exportDoc: inv('export'), preview: inv('preview'),
  list: inv('data:list'), load: inv('data:load'), save: inv('data:save'), remove: inv('data:delete'),
  openPath: inv('shell:open'), showPath: inv('shell:show'), openFolder: inv('folder:open'),
  logoDataUri: inv('logo:uri'), history: inv('history:get'),
  onUpdate: cb => ipcRenderer.on('update:available', (e, v) => cb(v)), installUpdate: inv('update:install'), openUpdatePage: inv('update:open'),
  backup: inv('backup:create'),
  platform: process.platform
});
