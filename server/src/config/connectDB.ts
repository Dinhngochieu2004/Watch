import Mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const connectDB = async () => {
    try {
        await Mongoose.connect(process.env.CONNECT_DB, {
            // TODO(ts): option đã bỏ từ Mongoose 6, không còn trong ConnectOptions; giữ nguyên để không đổi hành vi
            // @ts-expect-error
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log('MongoDB connected ✅');
    } catch (error) {
        console.error('Failed to connect to MongoDB', error);
    }
};

export = connectDB;
