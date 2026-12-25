'use strict';
const {app,BrowserWindow,shell,session}=require('electron');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const entry=path.join(__dirname,'index.html');
const allowed=pathToFileURL(entry).href;
function external(url){try{const u=new URL(url);if(['https:','http:','mailto:','tel:'].includes(u.protocol))shell.openExternal(url).catch(()=>{});}catch{}}
function createWindow(){
 const win=new BrowserWindow({width:1280,height:820,minWidth:760,minHeight:560,title:'Akylly Müşderi V23',backgroundColor:'#101a2d',webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
 win.removeMenu();
 win.webContents.setWindowOpenHandler(({url})=>{external(url);return {action:'deny'};});
 win.webContents.on('will-navigate',(e,url)=>{if(url!==allowed){e.preventDefault();external(url);}});
 win.loadFile(entry);
}
app.whenReady().then(()=>{session.defaultSession.setPermissionRequestHandler((_w,_p,cb)=>cb(false));createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
