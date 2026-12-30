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
    choices: ["cố gắng làm việc đều đặn", "làm việc thật nhanh cho xong", "chỉ làm khi có người nhắc", "làm một lần rồi nghỉ lâu"],
    answer: 0,
    hint: "Lan đọc sách mỗi tối, không bỏ ngày nào.",
  },
  {
    word: "dũng cảm",
    sentence: "Chú lính cứu hỏa dũng cảm chạy vào ngôi nhà đang cháy để cứu em bé.",
    choices: ["thích làm việc khó một mình", "không sợ nguy hiểm", "chạy thật nhanh khi gặp nạn", "thích đi vào nơi nguy hiểm"],
    answer: 1,
    hint: "Chú ấy biết nguy hiểm mà vẫn chạy vào.",
  },
  {
    word: "hiền lành",
    sentence: "Bà ngoại hiền lành, lúc nào cũng mỉm cười với các cháu.",
    choices: ["ít nói, hay ngồi một mình", "hay kể chuyện vui cho các cháu", "tốt bụng, nhẹ nhàng với mọi người", "không bao giờ giận ai lâu"],
    answer: 2,
    hint: "Bà luôn mỉm cười và không bao giờ mắng cháu.",
  },
  {
    word: "lễ phép",
    sentence: "Khi gặp thầy cô, Minh khoanh tay chào rất lễ phép.",
    choices: ["nói năng nhỏ nhẹ, dễ nghe", "ngồi ngay ngắn khi học bài", "biết chờ đến lượt của mình", "chào hỏi lịch sự, kính trọng"],
    answer: 3,
    hint: "Minh khoanh tay chào thầy cô.",
  },
  {
    word: "kiên nhẫn",
    sentence: "Em kiên nhẫn xếp từng khối gỗ, dù tháp đổ mấy lần em vẫn xếp lại.",
    choices: ["cố gắng mãi, không bỏ cuộc", "làm chậm rãi, không vội vàng", "làm từng bước thật chậm rãi", "làm lại đúng như lần trước"],
    answer: 0,
    hint: "Tháp đổ mấy lần mà em vẫn xếp lại.",
  },
  {
    word: "tò mò",
    sentence: "Chú mèo tò mò thò đầu vào chiếc hộp để xem bên trong có gì.",
    choices: ["thích khám phá mọi nơi", "muốn biết điều mới lạ", "thích chơi với những đồ vật mới", "thích nhìn ngắm xung quanh"],
    answer: 1,
    hint: "Mèo muốn biết trong hộp có gì.",
  },
  {
    word: "ngạc nhiên",
    sentence: "Cả lớp ngạc nhiên khi thấy chú chim bay vào cửa sổ lớp học.",
    choices: ["thấy vui vì chuyện lạ", "không hiểu chuyện gì xảy ra", "thấy lạ và bất ngờ", "giật mình vì tiếng động lớn"],
    answer: 2,
    hint: "Chim bay vào lớp là chuyện không ai nghĩ tới.",
  },
  {
    word: "lo lắng",
    sentence: "Mẹ lo lắng khi trời mưa to mà em vẫn chưa về nhà.",
    choices: ["nghĩ mãi về một chuyện buồn", "chờ đợi tin tức của ai đó", "không yên tâm khi ở một mình", "băn khoăn, sợ có chuyện không tốt"],
    answer: 3,
    hint: "Mẹ sợ em gặp mưa trên đường về.",
  },
  {
    word: "tự hào",
    sentence: "Bố tự hào khi thấy con gái đạt giải nhất cuộc thi vẽ.",
    choices: ["vui và hãnh diện về điều tốt", "vui vì được mọi người khen", "tin rằng mình làm rất giỏi", "thích kể về việc mình làm"],
    answer: 0,
    hint: "Con gái đạt giải nhất, bố rất vui.",
  },
  {
    word: "xấu hổ",
    sentence: "Bạn Hùng xấu hổ vì đọc sai trước cả lớp, mặt đỏ bừng lên.",
    choices: ["buồn vì bị bạn chê cười", "ngượng ngùng vì làm sai", "sợ mọi người nhìn vào mình", "không dám nói trước đám đông"],
    answer: 1,
    hint: "Mặt Hùng đỏ bừng lên.",
  },
  {
    word: "biết ơn",
    sentence: "Em biết ơn cô giáo đã dạy em đọc những chữ đầu tiên.",
    choices: ["nhớ mãi người đã dạy mình", "luôn nhớ lời dạy của cô giáo", "cảm ơn trong lòng vì được giúp đỡ", "kính trọng người lớn tuổi hơn"],
    answer: 2,
    hint: "Cô giáo đã dạy em đọc chữ.",
  },
  {
    word: "chia sẻ",
    sentence: "An chia sẻ hộp bút màu của mình với bạn ngồi cạnh.",
    choices: ["mời bạn cùng chơi trò chơi mới", "giúp bạn làm xong việc khó", "nhường phần tốt hơn cho bạn", "cho bạn dùng chung với mình"],
    answer: 3,
    hint: "An cho bạn dùng chung bút màu.",
  },
  {
    word: "giúp đỡ",
    sentence: "Anh Nam giúp đỡ bà cụ xách túi đồ qua đường.",
    choices: ["làm việc tốt cho người khác", "ở bên cạnh khi bạn gặp khó", "chỉ cho bạn cách làm đúng", "cổ vũ bạn khi bạn gặp khó"],
    answer: 0,
    hint: "Anh Nam xách túi đồ cho bà cụ.",
  },
  {
    word: "bảo vệ",
    sentence: "Chú chó bảo vệ ngôi nhà, sủa vang khi có người lạ đến gần.",
    choices: ["trông coi cẩn thận mọi lúc", "giữ gìn, không cho ai làm hại", "đứng chắn trước nguy hiểm", "giữ cho mọi thứ nguyên vẹn"],
    answer: 1,
    hint: "Chó sủa khi người lạ đến gần nhà.",
  },
  {
    word: "khám phá",
    sentence: "Các bạn nhỏ khám phá khu vườn và tìm thấy một tổ chim trên cây.",
    choices: ["đi xa để ngắm cảnh đẹp", "tìm kiếm một vật bị mất", "đi tìm hiểu những điều mới", "đi chơi ở một nơi thật xa"],
    answer: 2,
    hint: "Các bạn tìm thấy tổ chim khi đi xem khu vườn.",
  },
  {
    word: "tưởng tượng",
    sentence: "Bé tưởng tượng chiếc hộp giấy là một con tàu vũ trụ bay lên sao Hỏa.",
    choices: ["nhớ lại chuyện đã xảy ra", "mơ thấy những điều kỳ lạ", "nghĩ về một việc sắp tới", "nghĩ ra hình ảnh trong đầu"],
    answer: 3,
    hint: "Hộp giấy chỉ là hộp giấy, tàu vũ trụ là bé nghĩ ra.",
  },
  {
    word: "quyết tâm",
    sentence: "Dù bài toán khó, em quyết tâm làm cho bằng được mới nghỉ.",
    choices: ["nhất định làm đến cùng", "tin chắc mình sẽ làm được", "không sợ bài khó hay dài", "muốn làm xong trước mọi người"],
    answer: 0,
    hint: "Em không nghỉ cho đến khi làm xong.",
  },
  {
    word: "cẩn thận",
    sentence: "Khi qua đường, em cẩn thận nhìn trái, nhìn phải rồi mới bước đi.",
    choices: ["làm chậm để không bị sai", "chú ý để tránh nguy hiểm", "đi chậm để không bị ngã", "nhìn kỹ mọi thứ xung quanh"],
    answer: 1,
    hint: "Em nhìn trái, nhìn phải trước khi qua đường.",
  },
  {
    word: "thật thà",
    sentence: "Bạn Tuấn thật thà nhận lỗi khi làm vỡ chiếc cốc của mẹ.",
    choices: ["không giấu điều mình đã làm", "không bao giờ làm vỡ đồ đạc", "nói đúng sự thật", "không lấy đồ của người khác"],
    answer: 2,
    hint: "Tuấn nhận lỗi chứ không giấu.",
  },
  {
    word: "lặng lẽ",
    sentence: "Chú mèo lặng lẽ bước đi trên mái nhà, không gây một tiếng động.",
    choices: ["chậm rãi, không vội vàng", "một mình, không có ai bên", "đi một mình trong đêm tối", "yên lặng, nhẹ nhàng"],
    answer: 3,
    hint: "Mèo bước đi không gây tiếng động.",
  },
  {
    word: "rực rỡ",
    sentence: "Vườn hoa rực rỡ dưới nắng, đỏ, vàng, tím đủ màu.",
    choices: ["sáng và nhiều màu đẹp", "đẹp đẽ, ai nhìn cũng thích", "thơm ngát, ai cũng muốn ngửi", "nổi bật giữa mọi thứ xung quanh"],
    answer: 0,
    hint: "Hoa đỏ, vàng, tím dưới nắng.",
  },
  {
    word: "mênh mông",
    sentence: "Cánh đồng lúa mênh mông trải dài đến tận chân trời.",
    choices: ["rất dài, đi mãi không hết", "rất rộng lớn, không thấy bờ", "trống trải, ít người qua lại", "bằng phẳng, không có chỗ cao"],
    answer: 1,
    hint: "Cánh đồng trải dài đến tận chân trời.",
  },
  {
    word: "hối hả",
    sentence: "Sáng nay cả nhà hối hả chuẩn bị để kịp chuyến xe về quê.",
    choices: ["bận rộn với nhiều việc cùng lúc", "lo lắng vì sợ bị muộn giờ", "vội vàng, nhanh chóng", "chạy đi chạy lại không nghỉ"],
    answer: 2,
    hint: "Cả nhà sợ lỡ chuyến xe nên phải nhanh.",
  },
  {
    word: "dịu dàng",
    sentence: "Mẹ dịu dàng hát ru cho em bé ngủ.",
    choices: ["ấm áp, làm em bé thấy yên tâm", "hiền lành, không làm ai sợ", "chậm rãi, không gây tiếng động", "nhẹ nhàng, êm ái"],
    answer: 3,
    hint: "Tiếng hát ru êm ái giúp em bé ngủ.",
  },
];
