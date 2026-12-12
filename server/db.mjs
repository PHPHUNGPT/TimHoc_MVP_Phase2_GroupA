// MongoDB is the only production database. A test adapter is injected explicitly by tests.
export async function connectDatabase(){
  if(process.env.TIMHOC_TEST_MODE==='1'){
    if(process.env.NODE_ENV!=='test')throw new Error('Test adapter requires NODE_ENV=test.');
    const {openTestDatabase}=await import('../tests/test-db.mjs');
    return openTestDatabase(process.env.TEST_DB_FILE);
  }
  const {MongoClient}=await import('mongodb');
  const client=new MongoClient(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017',{serverSelectionTimeoutMS:6000,promoteBuffers:true});
  try{await client.connect();const db=client.db(process.env.MONGODB_DB||'timhoc');await db.command({ping:1});return {db,close:()=>client.close(),kind:'mongodb'};}
  catch(e){await client.close();throw new Error('Cannot connect to MongoDB. Start MongoDB or configure MONGODB_URI in .env. '+e.message);}
}
