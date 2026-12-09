// Database rules check (runs on Google's Firestore emulator, never the real database):
// who may send, read, answer feedback and read usage. Run: see tests/rules/README.md
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const {doc,getDoc,setDoc,deleteDoc,serverTimestamp,Timestamp,updateDoc,collection,getDocs,query,where,orderBy,limit,getCountFromServer,increment}=require('firebase/firestore');
const fs=require('fs'),path=require('path');
const FILE=process.env.RULES||path.join(__dirname,'..','..','firestore.rules');
let fails=0;const ok=async(p,m,want)=>{try{await (want?assertSucceeds(p):assertFails(p));console.log('PASS '+m)}catch(e){fails++;console.log('FAIL '+m+' — '+(e.message||e).slice(0,140))}};
(async()=>{
  const env=await initializeTestEnvironment({projectId:'goldfox-rules-test',firestore:{rules:fs.readFileSync(FILE,'utf8')}});
  await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();
    await setDoc(doc(d,'admin/owners'),{uids:['papa','mama']});
    await setDoc(doc(d,'feedback/r1'),{kind:'bug',text:'A',v:'260',plat:'ios',at:1,status:'new',uid:'userA'});
    await setDoc(doc(d,'feedback/r2'),{kind:'idea',text:'B',v:'260',plat:'android',at:2,status:'new',uid:'userB'});
    await setDoc(doc(d,'feedback/r3'),{kind:'love',text:'C',v:'260',plat:'web',at:3,status:'new'});
    await setDoc(doc(d,'usage/2026-11-28'),{dau:3,'v-log':40});
  });
  const anon=env.unauthenticatedContext().firestore(),A=env.authenticatedContext('userA').firestore(),B=env.authenticatedContext('userB').firestore(),
        papa=env.authenticatedContext('papa').firestore(),mama=env.authenticatedContext('mama').firestore(),friend=env.authenticatedContext('friend').firestore();
  const rep=x=>Object.assign({kind:'bug',text:'hello',v:'261',plat:'ios',at:Date.now(),status:'new'},x);
  const R=path.basename(FILE)+': ';
  // sending
  await ok(setDoc(doc(anon,'feedback/n1'),rep()),R+'anyone can send a report',true);
  await ok(setDoc(doc(A,'feedback/n2'),rep({uid:'userA'})),R+'a signed-in phone can send a report marked as its own',true);
  await ok(setDoc(doc(A,'feedback/n3'),rep({uid:'userB'})),R+'a phone can’t send a report pretending to be another phone',false);
  await ok(setDoc(doc(anon,'feedback/n4'),rep({status:'fixed'})),R+'a new report can’t arrive already “fixed”',false);
  await ok(setDoc(doc(anon,'feedback/n5'),rep({answer:'hi'})),R+'a sender can’t add an answer',false);
  await ok(setDoc(doc(anon,'feedback/n6'),rep({text:'x'.repeat(2001)})),R+'text over 2000 characters is refused',false);
  // reading your own
  await ok(getDoc(doc(A,'feedback/r1')),R+'userA reads its own report',true);
  await ok(getDoc(doc(A,'feedback/r2')),R+'userA can’t read userB’s report',false);
  await ok(getDoc(doc(A,'feedback/r3')),R+'userA can’t read a report without an owner phone',false);
  await ok(getDoc(doc(anon,'feedback/r1')),R+'a phone that isn’t signed in can’t read reports',false);
  await ok(getDocs(query(collection(A,'feedback'))),R+'userA can’t list all reports',false);
  await ok(getDocs(query(collection(friend,'feedback'),orderBy('at','desc'),limit(60))),R+'a friend/tester phone can’t list all reports',false);
  // owners (your family's phones)
  await ok(getDocs(query(collection(papa,'feedback'),orderBy('at','desc'),limit(60))),R+'owner (papa) lists all reports',true);
  await ok(getDocs(query(collection(mama,'feedback'),orderBy('at','desc'),limit(60))),R+'owner (mama) lists all reports',true);
  await ok(getCountFromServer(query(collection(papa,'feedback'),where('status','==','new'))),R+'owner counts new reports',true);
  await ok(getCountFromServer(query(collection(friend,'feedback'),where('status','==','new'))),R+'a non-owner can’t count reports',false);
  await ok(updateDoc(doc(papa,'feedback/r1'),{status:'fixed',fixedIn:'261',answer:'Thanks!',answerAt:5}),R+'owner answers and marks fixed',true);
  await ok(updateDoc(doc(papa,'feedback/r2'),{text:'changed'}),R+'owner can’t change what someone wrote',false);
  await ok(updateDoc(doc(A,'feedback/r1'),{status:'new'}),R+'the sender can’t change the status',false);
  await ok(updateDoc(doc(B,'feedback/r1'),{answer:'fake'}),R+'another phone can’t answer',false);
  await ok(getDoc(doc(A,'feedback/r1')),R+'userA reads the answer on its own report',true);
  // owners list
  await ok(getDoc(doc(papa,'admin/owners')),R+'an owner phone can check the owners list',true);
  await ok(getDoc(doc(friend,'admin/owners')),R+'a non-owner can’t read the owners list',false);
  await ok(setDoc(doc(friend,'admin/owners'),{uids:['friend']}),R+'nobody can add themselves as owner from a phone',false);
  await ok(setDoc(doc(papa,'admin/owners'),{uids:['papa','friend']}),R+'even an owner phone can’t change the list (Firebase console only)',false);
  // usage counts
  await ok(setDoc(doc(anon,'usage/2026-11-28'),{dau:increment(1),'v-log':increment(5)},{merge:true}),R+'any phone can add usage counts',true);
  await ok(setDoc(doc(anon,'usage/not-a-date'),{dau:1}),R+'usage only goes into date documents',false);
  await ok(getDoc(doc(A,'usage/2026-11-28')),R+'a normal phone can’t read usage',false);
  await ok(getDocs(query(collection(papa,'usage'))),R+'owner reads usage',true);
  // FAM-C invite codes
  const inv=(x)=>Object.assign({f:'FAMILYcode_0123456789',exp:Timestamp.fromMillis(Date.now()+24*36e5),by:'userA',at:serverTimestamp(),n:'Luna'},x);
  await ok(setDoc(doc(A,'invites/AB2C3D'),inv()),R+'a signed-in phone makes an invite code',true);
  await ok(setDoc(doc(anon,'invites/AB2C3E'),inv()),R+'no invite without signing in',false);
  await ok(setDoc(doc(A,'invites/AB2C3F'),inv({by:'userB'})),R+'an invite can’t claim another phone made it',false);
  await ok(setDoc(doc(A,'invites/AB2C3G'),inv({exp:Timestamp.fromMillis(Date.now()+30*36e5)})),R+'an invite can’t last longer than about a day',false);
  await ok(setDoc(doc(A,'invites/ab2c3h'),inv()),R+'odd-looking codes are refused',false);
  await ok(setDoc(doc(A,'invites/AB2C3J'),inv({extra:1})),R+'nothing else can be stored in an invite',false);
  await ok(setDoc(doc(B,'invites/AB2C3D'),inv({by:'userB'})),R+'an existing code can’t be taken over',false);
  await ok(getDoc(doc(B,'invites/AB2C3D')),R+'someone with the code reads it',true);
  await ok(getDocs(query(collection(B,'invites'))),R+'nobody can list invite codes',false);
  await env.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),'invites/OLD234'),inv({exp:Timestamp.fromMillis(Date.now()-6e4)}))});
  await ok(getDoc(doc(B,'invites/OLD234')),R+'an ended code no longer works',false);
  await ok(deleteDoc(doc(B,'invites/AB2C3D')),R+'Stop deletes a code',true);
  await ok(getDoc(doc(B,'invites/AB2C3D')),R+'a stopped code no longer works',false);
  await env.cleanup();
  console.log(fails?'✗ '+fails+' rules checks failed':'✓ All rules checks passed');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
