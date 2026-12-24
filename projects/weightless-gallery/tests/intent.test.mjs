import {test} from 'node:test';
import assert from 'node:assert/strict';
import {NavigationIntent} from '../src/navigation-intent.mjs';
test('E during travel opens only after the matching destination arrives',()=>{
 const nav=new NavigationIntent();nav.begin('stone');assert.equal(nav.request(),true);assert.equal(nav.pending,'stone');assert.equal(nav.arrive('stone'),true);assert.equal(nav.pending,null);
});
test('changing destination invalidates a previously requested close-up',()=>{
 const nav=new NavigationIntent();nav.begin('stone');nav.request();nav.begin('breath');assert.equal(nav.arrive('stone'),false);assert.equal(nav.destination,'breath');assert.equal(nav.arrive('breath'),false);
});
test('taking over movement or returning home clears the pending read',()=>{
 const nav=new NavigationIntent();nav.begin('fold');nav.request();nav.cancel();assert.equal(nav.arrive('fold'),false);assert.equal(nav.request(),false);
});
