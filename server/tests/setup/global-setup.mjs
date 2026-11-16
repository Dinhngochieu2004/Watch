import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;

// Chạy ở tiến trình chính, trước khi worker được tạo, nên worker thừa hưởng CONNECT_DB.
export async function setup() {
    mongod = await MongoMemoryServer.create();
    process.env.CONNECT_DB = mongod.getUri('watch-test');
}

export async function teardown() {
    await mongod?.stop();
}
