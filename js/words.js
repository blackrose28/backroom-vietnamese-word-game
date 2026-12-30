// Vietnamese word bank for the catch quiz.
// Level: grade 2 (lớp 2), in the spirit of the Kết nối tri thức
// Tiếng Việt 2 books. All sentences are original.
//
// Each entry:
//   word     – the word being learned (shown highlighted in the sentence)
//   sentence – a short original sentence using the word
//   choices  – four possible meanings, only one correct
//   answer   – index of the correct choice in `choices`
//   hint     – a gentle hint shown after a wrong pick
//
// To add a word, copy an entry and change the fields. Keep the
// sentence short and make the wrong choices plausible but clearly
// different in meaning, so the child has to actually read.

export const WORDS = [
  {
    word: "chăm chỉ",
    sentence: "Bạn Lan chăm chỉ đọc sách mỗi tối trước khi đi ngủ.",
    choices: ["lười biếng, không muốn làm", "cố gắng làm việc đều đặn", "hay quên đồ đạc", "thích chơi một mình"],
    answer: 1,
    hint: "Lan đọc sách mỗi tối, không bỏ ngày nào.",
  },
  {
    word: "dũng cảm",
    sentence: "Chú lính cứu hỏa dũng cảm chạy vào ngôi nhà đang cháy để cứu em bé.",
    choices: ["rất sợ hãi", "không sợ nguy hiểm", "chạy rất nhanh", "mặc áo màu đỏ"],
    answer: 1,
    hint: "Chú ấy biết nguy hiểm mà vẫn chạy vào.",
  },
  {
    word: "hiền lành",
    sentence: "Bà ngoại hiền lành, lúc nào cũng mỉm cười với các cháu.",
    choices: ["hay cáu gắt", "tốt bụng, nhẹ nhàng", "nói rất to", "thích ngủ sớm"],
    answer: 1,
    hint: "Bà luôn mỉm cười và không bao giờ mắng cháu.",
  },
  {
    word: "lễ phép",
    sentence: "Khi gặp thầy cô, Minh khoanh tay chào rất lễ phép.",
    choices: ["chào hỏi lịch sự, kính trọng", "chạy nhảy ồn ào", "nói chuyện thật nhanh", "cười thật to"],
    answer: 0,
    hint: "Minh khoanh tay chào thầy cô.",
  },
  {
    word: "kiên nhẫn",
    sentence: "Em kiên nhẫn xếp từng khối gỗ, dù tháp đổ mấy lần em vẫn xếp lại.",
    choices: ["bỏ cuộc ngay", "chờ đợi và cố gắng, không bỏ cuộc", "làm thật vội vàng", "khóc khi gặp khó"],
    answer: 1,
    hint: "Tháp đổ mấy lần mà em vẫn xếp lại.",
  },
  {
    word: "tò mò",
    sentence: "Chú mèo tò mò thò đầu vào chiếc hộp để xem bên trong có gì.",
    choices: ["muốn biết điều mới lạ", "buồn ngủ", "sợ hãi bỏ chạy", "đói bụng"],
    answer: 0,
    hint: "Mèo muốn biết trong hộp có gì.",
  },
  {
    word: "ngạc nhiên",
    sentence: "Cả lớp ngạc nhiên khi thấy chú chim bay vào cửa sổ lớp học.",
    choices: ["buồn bã", "thấy lạ và bất ngờ", "mệt mỏi", "tức giận"],
    answer: 1,
    hint: "Chim bay vào lớp là chuyện không ai nghĩ tới.",
  },
  {
    word: "lo lắng",
    sentence: "Mẹ lo lắng khi trời mưa to mà em vẫn chưa về nhà.",
    choices: ["vui mừng", "yên tâm ngủ ngon", "băn khoăn, sợ có chuyện không tốt", "thích thú"],
    answer: 2,
    hint: "Mẹ sợ em gặp mưa trên đường về.",
  },
  {
    word: "tự hào",
    sentence: "Bố tự hào khi thấy con gái đạt giải nhất cuộc thi vẽ.",
    choices: ["xấu hổ", "vui và hãnh diện về điều tốt", "ghen tị", "lo sợ"],
    answer: 1,
    hint: "Con gái đạt giải nhất, bố rất vui.",
  },
  {
    word: "xấu hổ",
    sentence: "Bạn Hùng xấu hổ vì đọc sai trước cả lớp, mặt đỏ bừng lên.",
    choices: ["tự tin", "ngượng ngùng vì làm sai", "vui vẻ", "dũng cảm"],
    answer: 1,
    hint: "Mặt Hùng đỏ bừng lên.",
  },
  {
    word: "biết ơn",
    sentence: "Em biết ơn cô giáo đã dạy em đọc những chữ đầu tiên.",
    choices: ["quên mất", "cảm ơn trong lòng vì được giúp đỡ", "không thích", "sợ hãi"],
    answer: 1,
    hint: "Cô giáo đã dạy em đọc chữ.",
  },
  {
    word: "chia sẻ",
    sentence: "An chia sẻ hộp bút màu của mình với bạn ngồi cạnh.",
    choices: ["giấu đi không cho ai", "cho bạn dùng chung", "làm mất đồ", "mua đồ mới"],
    answer: 1,
    hint: "An cho bạn dùng chung bút màu.",
  },
  {
    word: "giúp đỡ",
    sentence: "Anh Nam giúp đỡ bà cụ xách túi đồ qua đường.",
    choices: ["đứng nhìn", "làm việc tốt cho người khác", "chạy đi chơi", "ngủ trưa"],
    answer: 1,
    hint: "Anh Nam xách túi đồ cho bà cụ.",
  },
  {
    word: "bảo vệ",
    sentence: "Chú chó bảo vệ ngôi nhà, sủa vang khi có người lạ đến gần.",
    choices: ["giữ gìn, không cho ai làm hại", "phá hỏng", "đi xa nhà", "ngủ say"],
    answer: 0,
    hint: "Chó sủa khi người lạ đến gần nhà.",
  },
  {
    word: "khám phá",
    sentence: "Các bạn nhỏ khám phá khu vườn và tìm thấy một tổ chim trên cây.",
    choices: ["ngủ trong nhà", "đi tìm hiểu những điều mới", "quét sân", "học thuộc bài"],
    answer: 1,
    hint: "Các bạn tìm thấy tổ chim khi đi xem khu vườn.",
  },
  {
    word: "tưởng tượng",
    sentence: "Bé tưởng tượng chiếc hộp giấy là một con tàu vũ trụ bay lên sao Hỏa.",
    choices: ["nhìn thấy thật", "nghĩ ra hình ảnh trong đầu", "nghe tiếng động", "chạm vào đồ vật"],
    answer: 1,
    hint: "Hộp giấy chỉ là hộp giấy, tàu vũ trụ là bé nghĩ ra.",
  },
  {
    word: "quyết tâm",
    sentence: "Dù bài toán khó, em quyết tâm làm cho bằng được mới nghỉ.",
    choices: ["bỏ dở giữa chừng", "nhất định làm đến cùng", "làm cho xong thật nhanh", "nhờ bạn làm hộ"],
    answer: 1,
    hint: "Em không nghỉ cho đến khi làm xong.",
  },
  {
    word: "cẩn thận",
    sentence: "Khi qua đường, em cẩn thận nhìn trái, nhìn phải rồi mới bước đi.",
    choices: ["vội vàng chạy qua", "chú ý để tránh nguy hiểm", "nhắm mắt đi", "vừa đi vừa chơi"],
    answer: 1,
    hint: "Em nhìn trái, nhìn phải trước khi qua đường.",
  },
  {
    word: "thật thà",
    sentence: "Bạn Tuấn thật thà nhận lỗi khi làm vỡ chiếc cốc của mẹ.",
    choices: ["nói dối", "nói đúng sự thật", "giấu đồ đi", "đổ lỗi cho em"],
    answer: 1,
    hint: "Tuấn nhận lỗi chứ không giấu.",
  },
  {
    word: "lặng lẽ",
    sentence: "Chú mèo lặng lẽ bước đi trên mái nhà, không gây một tiếng động.",
    choices: ["ồn ào", "yên lặng, nhẹ nhàng", "nhanh nhẹn", "vui vẻ"],
    answer: 1,
    hint: "Mèo bước đi không gây tiếng động.",
  },
  {
    word: "rực rỡ",
    sentence: "Vườn hoa rực rỡ dưới nắng, đỏ, vàng, tím đủ màu.",
    choices: ["tối tăm", "sáng và nhiều màu đẹp", "héo úa", "nhỏ bé"],
    answer: 1,
    hint: "Hoa đỏ, vàng, tím dưới nắng.",
  },
  {
    word: "mênh mông",
    sentence: "Cánh đồng lúa mênh mông trải dài đến tận chân trời.",
    choices: ["rất rộng lớn", "rất nhỏ hẹp", "rất cao", "rất sâu"],
    answer: 0,
    hint: "Cánh đồng trải dài đến tận chân trời.",
  },
  {
    word: "hối hả",
    sentence: "Sáng nay cả nhà hối hả chuẩn bị để kịp chuyến xe về quê.",
    choices: ["thong thả, chậm rãi", "vội vàng, nhanh chóng", "buồn ngủ", "vui chơi"],
    answer: 1,
    hint: "Cả nhà sợ lỡ chuyến xe nên phải nhanh.",
  },
  {
    word: "dịu dàng",
    sentence: "Mẹ dịu dàng hát ru cho em bé ngủ.",
    choices: ["to tiếng", "nhẹ nhàng, êm ái", "nhanh nhẹn", "mạnh mẽ"],
    answer: 1,
    hint: "Tiếng hát ru êm ái giúp em bé ngủ.",
  },
];
