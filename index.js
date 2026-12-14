require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const Diary = require('./models/Diary');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

let isConnected = false;
const connectDB = async () => {
  if (isConnected) return;
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    isConnected = true;
    console.log('MongoDB 연결 성공');
  } catch (err) {
    console.error('MongoDB 연결 실패:', err);
  }
};

app.use('/api', async (req, res, next) => {
  await connectDB();
  next();
});

// 1. 일기 리스트 조회
app.get('/api/diaries', async (req, res) => {
  try {
    const diaries = await Diary.find().sort({ createdAt: -1 });
    res.json(diaries);
  } catch (err) {
    res.status(500).json({ message: '일기 목록을 불러오지 못했습니다.' });
  }
});

// 2. 일기 쓰기
app.post('/api/diaries', async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: '제목과 내용을 모두 입력하세요.' });
    }
    const newDiary = new Diary({ title, content });
    await newDiary.save();
    res.status(201).json(newDiary);
  } catch (err) {
    res.status(500).json({ message: '일기 저장에 실패했습니다.' });
  }
});

// 3. 일기 수정하기
app.put('/api/diaries/:id', async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: '제목과 내용을 모두 입력하세요.' });
    }
    const updatedDiary = await Diary.findByIdAndUpdate(
      req.params.id,
      { title, content },
      { new: true }
    );
    if (!updatedDiary) {
      return res.status(404).json({ message: '일기를 찾을 수 없습니다.' });
    }
    res.json(updatedDiary);
  } catch (err) {
    res.status(500).json({ message: '일기 수정에 실패했습니다.' });
  }
});

// 4. 일기 삭제하기
app.delete('/api/diaries/:id', async (req, res) => {
  try {
    const deletedDiary = await Diary.findByIdAndDelete(req.params.id);
    if (!deletedDiary) {
      return res.status(404).json({ message: '일기를 찾을 수 없습니다.' });
    }
    res.json({ message: '일기가 삭제되었습니다.' });
  } catch (err) {
    res.status(500).json({ message: '일기 삭제에 실패했습니다.' });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`서버가 http://localhost:${PORT} 에서 실행 중입니다.`);
    });
  });
}

module.exports = app;