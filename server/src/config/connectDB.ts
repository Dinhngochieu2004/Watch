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
        // Trước đây chỉ log rồi vẫn listen, nên mọi request lỗi khó hiểu thay vì
        // báo hỏng ngay lúc khởi động.
        console.error('Failed to connect to MongoDB', error);
        process.exit(1);
    }
};

export = connectDB;
