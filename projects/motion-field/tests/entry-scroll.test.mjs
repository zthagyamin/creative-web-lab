import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function setup(initialHash='',initialScroll=0){
  const events={};let scrollY=initialScroll,storyStart=null;
  const app={innerHTML:'',querySelector(){return {focus(){scrollY=500;}};}};
  const toggle={addEventListener(){},setAttribute(){},textContent:'',disabled:false};
  const stage={};const location={hash:initialHash};
  const motion={paused:false,systemReduced:false,addEventListener(){},removeEventListener(){},toggle(){}};
  const window={addEventListener(type,fn){events[type]=fn;},scrollTo(_x,y){scrollY=y;}};
  const document={title:'',querySelector(sel){return sel==='#app'?app:sel==='.motion-toggle'?toggle:stage;}};
  const mountStory=()=>{storyStart=scrollY;return ()=>{};},mountField=()=>()=>{};
  const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8').replace(/^import .*;\s*$/gm,'');
  vm.runInNewContext(source,{document,window,location,motion,mountStory,mountField,console});
  return {navigate(hash,scroll){scrollY=scroll;location.hash=hash;events.hashchange();},get storyStart(){return storyStart;}};
}

test('entering an experiment from a scrolled catalogue starts at its own beginning',()=>{
  const app=setup();app.navigate('#story',500);
  assert.equal(app.storyStart,0);
});

test('a direct story entry does not override an existing browser scroll position',()=>{
  const app=setup('#story',500);
  assert.equal(app.storyStart,500);
});
