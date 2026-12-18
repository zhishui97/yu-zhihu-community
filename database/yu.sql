PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;
CREATE TABLE IF NOT EXISTS "fan_questions" (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT,
  author TEXT,
  excerpt TEXT,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  status TEXT DEFAULT 'published',
  time TEXT,
  data TEXT
);
INSERT INTO fan_questions VALUES('q1','人要怎样才能过好这一生？又能给这个世界留下什么？','人生','青夜','先讲一个故事。一位百岁老人被问到：「这一生最后悔的是什么？」他说：「后悔把太多时间，花在了不值得的人和事上。」',233,24,'published','2026-12-04T06:35:04.216Z','{"tags":["人生","成长","生活"],"detail":"我们这一代人，比任何时候都更努力，也更焦虑。到底什么样的生活才算「过好」？普通人又能在离开时，给这个世界留下些什么？","feed_order":1,"is_feed":1,"feed_from":"","images":["images/illustrations/cat-autumn.svg"],"discuss":{"text":"人要怎样才能过好这一生","count":"1198 万人正在热议"},"feed_author":{"seed":2,"avatar":"images/avatars/qingye.svg","followerText":"","verified":false},"collects":47,"answer_count":1039,"follow_count":2589,"view_count":189321}');
INSERT INTO fan_questions VALUES('q2','为什么英语表达不了汉语中「良揪」、「Q弹」、「筋道」等高级概念？','语言','一派西山千古秀','[图片]你给翻译翻译，什么叫高级概念。 总载体，主战场，突破口，新篇章，动力源，试验田，排...',986,88,'published','2026-12-03T05:35:04.225Z','{"tags":["语言"],"detail":"[图片]你给翻译翻译，什么叫高级概念。 总载体，主战场，突破口，新篇章，动力源，试验田，排...","feed_order":2,"is_feed":1,"feed_from":"","images":["images/illustrations/feed-3.svg"],"discuss":{"text":"汉语的高级概念","count":"384 万人正在热议"},"feed_author":{"seed":4,"avatar":"","followerText":"1.2 万人关注","verified":true},"collects":512,"answer_count":1286,"follow_count":3420,"view_count":0}');
INSERT INTO fan_questions VALUES('q3','长期熬夜的人，后来都怎么样了？','健康','睡前研究所','熬夜最可怕的不是第二天困，而是你逐渐失去了「白天把事情做完」的能力。身体会用三层代价来提醒你：注意力、情绪、免疫力。',3421,236,'published','2026-12-02T04:35:04.227Z','{"tags":["健康"],"detail":"熬夜最可怕的不是第二天困，而是你逐渐失去了「白天把事情做完」的能力。身体会用三层代价来提醒你：注意力、情绪、免疫力。","feed_order":3,"is_feed":1,"feed_from":"被 林晚晴 赞同","images":[],"discuss":{"text":"熬夜的真实代价","count":"612 万人正在热议"},"feed_author":{"seed":6,"avatar":"","followerText":"8.4 万人关注","verified":false},"collects":1890,"answer_count":2034,"follow_count":4870,"view_count":0}');
INSERT INTO fan_questions VALUES('q4','如何评价小米 15 Ultra 的影像系统？','数码','数码小王子','这一代的潜望长焦终于不再是「白天玩具」。夜景、人像、视频防抖都有明显进步，但在高倍变焦下的涂抹感依然存在。',2108,154,'published','2026-12-01T03:35:04.229Z','{"tags":["数码"],"detail":"这一代的潜望长焦终于不再是「白天玩具」。夜景、人像、视频防抖都有明显进步，但在高倍变焦下的涂抹感依然存在。","feed_order":4,"is_feed":1,"feed_from":"","images":[],"discuss":{"text":"小米 15 Ultra 影像","count":"245 万人正在热议"},"feed_author":{"seed":1,"avatar":"","followerText":"5.7 万人关注","verified":true},"collects":736,"answer_count":864,"follow_count":1926,"view_count":0}');
INSERT INTO fan_questions VALUES('q5','有哪些适合大学生的高质量免费学习资源？','学习','学习委员','把「收藏夹吃灰」变成真正的学习，只差一个原则：先解决当下的具体问题，再扩展知识边界。推荐几个亲测有效的公开课与数据库。',1786,91,'published','2026-11-30T02:35:04.231Z','{"tags":["学习"],"detail":"把「收藏夹吃灰」变成真正的学习，只差一个原则：先解决当下的具体问题，再扩展知识边界。推荐几个亲测有效的公开课与数据库。","feed_order":5,"is_feed":1,"feed_from":"被 山海 赞同","images":[],"discuss":{"text":"大学学习资源","count":"198 万人正在热议"},"feed_author":{"seed":3,"avatar":"","followerText":"3.1 万人关注","verified":false},"collects":2402,"answer_count":1560,"follow_count":4012,"view_count":0}');
INSERT INTO fan_questions VALUES('q6','为什么越来越多的人开始选择「极简生活」？','生活','麦子','极简不是把东西扔光，而是把注意力从「拥有」转向「使用」。当你不再用购物来缓解焦虑，生活反而会变得更有质感。',963,72,'published','2026-11-29T06:35:04.233Z','{"tags":["生活"],"detail":"极简不是把东西扔光，而是把注意力从「拥有」转向「使用」。当你不再用购物来缓解焦虑，生活反而会变得更有质感。","feed_order":6,"is_feed":1,"feed_from":"","images":[],"discuss":{"text":"极简生活","count":"156 万人正在热议"},"feed_author":{"seed":7,"avatar":"","followerText":"2.2 万人关注","verified":false},"collects":688,"answer_count":742,"follow_count":1638,"view_count":0}');
INSERT INTO fan_questions VALUES('q7','普通人如何建立自己的知识管理体系？','效率','白板先生','先别急着选工具。知识管理的核心是「输入—加工—输出」的闭环，工具只是容器。一个最简可行的方案：每周一篇 500 字复盘。',1520,63,'published','2026-11-28T05:35:04.235Z','{"tags":["效率"],"detail":"先别急着选工具。知识管理的核心是「输入—加工—输出」的闭环，工具只是容器。一个最简可行的方案：每周一篇 500 字复盘。","feed_order":7,"is_feed":1,"feed_from":"被 维生素P 赞同","images":[],"discuss":{"text":"知识管理体系","count":"132 万人正在热议"},"feed_author":{"seed":5,"avatar":"","followerText":"1.9 万人关注","verified":false},"collects":1993,"answer_count":1128,"follow_count":2860,"view_count":0}');
INSERT INTO fan_questions VALUES('q8','旅行真的能让人找到自我吗？','旅行','阿澈','旅行不会自动改变一个人，它只是把你从熟悉的环境里拎出来，让你有机会重新观察自己。真正的改变发生在回来之后。',2680,187,'published','2026-12-04T04:35:04.237Z','{"tags":["旅行"],"detail":"旅行不会自动改变一个人，它只是把你从熟悉的环境里拎出来，让你有机会重新观察自己。真正的改变发生在回来之后。","feed_order":8,"is_feed":1,"feed_from":"","images":[],"discuss":{"text":"旅行的意义","count":"287 万人正在热议"},"feed_author":{"seed":0,"avatar":"","followerText":"6.6 万人关注","verified":false},"collects":1105,"answer_count":1965,"follow_count":5210,"view_count":0}');
INSERT INTO fan_questions VALUES('q9','有哪些适合通勤路上听的高质量播客？','推荐','林深','通勤是一天里少有的不被打扰的时间。',432,18,'published','2026-12-03T03:35:04.239Z','{"tags":["推荐"],"detail":"通勤是一天里少有的不被打扰的时间。","feed_order":0,"is_feed":0,"feed_from":"","images":[],"discuss":null,"feed_author":{"seed":0,"avatar":"","followerText":"","verified":false},"collects":0,"answer_count":0,"follow_count":0,"view_count":0}');
INSERT INTO fan_questions VALUES('q10','如何在大学期间建立稳定的作息？','校园','苏黎','固定起床时间比固定睡觉时间更重要。',657,34,'published','2026-12-02T02:35:04.241Z','{"tags":["校园"],"detail":"固定起床时间比固定睡觉时间更重要。","feed_order":0,"is_feed":0,"feed_from":"","images":[],"discuss":null,"feed_author":{"seed":0,"avatar":"","followerText":"","verified":false},"collects":0,"answer_count":0,"follow_count":0,"view_count":0}');
INSERT INTO fan_questions VALUES('q11','为什么有些人对咖啡因特别敏感？','科学','山海','咖啡因的代谢速度和基因有关。',892,41,'published','2026-12-01T06:35:04.243Z','{"tags":["科学"],"detail":"咖啡因的代谢速度和基因有关。","feed_order":0,"is_feed":0,"feed_from":"","images":[],"discuss":null,"feed_author":{"seed":0,"avatar":"","followerText":"","verified":false},"collects":0,"answer_count":0,"follow_count":0,"view_count":0}');
INSERT INTO fan_questions VALUES('q12','有哪些低成本提升幸福感的小事？','生活','阿暖','晒太阳、散步、认真吃一顿饭。',1204,76,'published','2026-11-30T05:35:04.245Z','{"tags":["生活"],"detail":"晒太阳、散步、认真吃一顿饭。","feed_order":0,"is_feed":0,"feed_from":"","images":[],"discuss":null,"feed_author":{"seed":0,"avatar":"","followerText":"","verified":false},"collects":0,"answer_count":0,"follow_count":0,"view_count":0}');
INSERT INTO fan_questions VALUES('q13','如何评价「数字游民」这种生活方式？','职场','沈一舟','数字游民不是旅行，而是换一种方式工作。',318,12,'pending','2026-11-29T04:35:04.247Z','{"tags":["职场"],"detail":"数字游民不是旅行，而是换一种方式工作。","feed_order":0,"is_feed":0,"feed_from":"","images":[],"discuss":null,"feed_author":{"seed":0,"avatar":"","followerText":"","verified":false},"collects":0,"answer_count":0,"follow_count":0,"view_count":0}');
INSERT INTO fan_questions VALUES('q14','普通人如何开始第一次力量训练？','健身','顾学长','从每天一个俯卧撑开始，比办卡更重要。',274,9,'pending','2026-11-28T03:35:04.249Z','{"tags":["健身"],"detail":"从每天一个俯卧撑开始，比办卡更重要。","feed_order":0,"is_feed":0,"feed_from":"","images":[],"discuss":null,"feed_author":{"seed":0,"avatar":"","followerText":"","verified":false},"collects":0,"answer_count":0,"follow_count":0,"view_count":0}');
INSERT INTO fan_questions VALUES('q15','为什么越长大越觉得时间过得快？','心理','小满','新鲜感变少，记忆的密度就变低了。',506,22,'pending','2026-12-04T02:35:04.251Z','{"tags":["心理"],"detail":"新鲜感变少，记忆的密度就变低了。","feed_order":0,"is_feed":0,"feed_from":"","images":[],"discuss":null,"feed_author":{"seed":0,"avatar":"","followerText":"","verified":false},"collects":0,"answer_count":0,"follow_count":0,"view_count":0}');
INSERT INTO fan_questions VALUES('q-1797572969200','答辩演示：前后端联调测试问题','测试','管理员','这是通过后台管理新增的联调数据，用于验证前台和后台实时同步。',8,0,'published','2026-12-18T05:49:29.200Z','{"tags": ["测试"], "detail": "本问题由管理员在后台新增，前台信息流、搜索和问题详情都能看到。", "feed_order": 1, "is_feed": 1, "feed_from": "", "images": [], "discuss": null, "feed_author": {"seed": 0, "avatar": "", "followerText": "", "verified": false}, "collects": 0, "answer_count": 0, "follow_count": 0, "view_count": 0}');
INSERT INTO fan_questions VALUES('q-1797575866738','1','未分类','匿名','',0,0,'published','2026-12-18T06:37:46.738Z','{"tags":["未分类"],"detail":"","feed_order":99,"is_feed":1,"feed_from":"","images":[],"discuss":null,"feed_author":{"seed":0,"avatar":"","followerText":"","verified":false},"collects":0,"answer_count":0,"follow_count":0,"view_count":0}');
CREATE TABLE IF NOT EXISTS "fan_answers" (
  id TEXT PRIMARY KEY,
  question_id TEXT,
  question_title TEXT,
  author TEXT,
  excerpt TEXT,
  likes INTEGER DEFAULT 0,
  status TEXT DEFAULT 'published',
  time TEXT,
  data TEXT
);
INSERT INTO fan_answers VALUES('a1','q1','人要怎样才能过好这一生？又能给这个世界留下什么？','青夜','先讲一个故事。一位百岁老人被问到：这一生最后悔的是什么？',253,'published','2026-12-04T04:35:04.254Z','{"content":"<p>先讲一个故事。</p>\n<p>一位百岁老人接受采访，记者问他：“您这一生最后悔的事是什么？”</p>\n<p>老人沉默了很久，说：“后悔把太多时间，花在了不值得的人和事上。”</p>\n<p>记者又问：“那您觉得，人要怎样才能过好这一生？”</p>\n<p>老人笑了笑，说了六句话。</p>\n<p>第一，把身体放在第一位。年轻的时候拿命换钱，老了才知道，钱换不回命。能按时吃饭、好好睡觉、每周动一动，已经赢过大多数人。</p>\n<p>第二，把时间留给重要的人。父母会老，孩子会长大，朋友会走散。别总说“等以后”，很多人和事，没有以后。</p>\n<p>第三，做一件能长期积累的事。写作、种花、编程、做饭都算。它未必让你发财，但会在漫长的岁月里，给你一个稳定的内核。</p>\n<p>第四，允许自己普通。不是每个人都要成为主角。把日子过得踏实、把身边的人照顾好，本身就是一种了不起。</p>\n<p>第五，保持一点好奇心。世界很大，别太早对一切说“没意思”。愿意学新东西的人，老得慢一些。</p>\n<p><span class=\"fan-ans-last__text\">第六，别把“过好这一生”当成一个需要交卷的考试。认真吃好每一顿饭，睡好每一个觉，爱值得爱的人，就已经很好了。</span></p>","author_bio":"清风烈阳秋，谁人道我忧。","avatar":"images/avatars/qingye.svg","avatar_seed":2,"verified":true,"collects":48,"comment_count":25,"listeners":2}');
INSERT INTO fan_answers VALUES('a2','q2','为什么英语表达不了汉语中「良揪」、「Q弹」、「筋道」等高级概念？','一派西山千古秀','因为语言不是词对词的映射，而是经验对经验的映射。',986,'published','2026-12-03T03:35:04.263Z','{"content":"<p>因为语言不是「词对词」的映射，而是「经验对经验」的映射。</p>\n<p>「Q弹」描述的不只是弹性，还有入口那一瞬间的回弹、温度和咀嚼感。英语里的 chewy、springy、bouncy 各拿走了一部分，却拼不出完整的感受。</p>\n<p>「筋道」更是如此。它同时包含韧性、嚼劲和「不断裂」的期待。你在面馆说「这面很筋道」，厨师听到的是手艺被认可；翻译成 al dente，意大利人想到的是另一套面条标准。</p>\n<p>「良揪」这种方言词，往往绑定了一个地方的生活场景。离开那个场景，词就失去了重量。翻译能做的是解释，不是等号。</p>\n<p>所以，不是英语表达不了高级概念，而是每种语言都在用自己的方式切分世界。真正高级的从来不是词，是词背后那套细密的感受。</p>\n<p><span class=\"fan-ans-last__text\">下次遇到翻不出来的词，别急着找对应词，先讲讲那个画面。</span></p>","author_bio":"语言爱好者 · 琢磨词与词之间的缝隙","avatar":"","avatar_seed":4,"verified":true,"collects":512,"comment_count":88,"listeners":8}');
INSERT INTO fan_answers VALUES('a3','q3','长期熬夜的人，后来都怎么样了？','睡前研究所','长期熬夜的人，最后大多会变成两种样子。',3421,'published','2026-12-02T02:35:04.269Z','{"content":"<p>长期熬夜的人，最后大多会变成两种样子：一种是身体先报警，一种是情绪先垮掉。</p>\n<p>最开始只是第二天困。后来是注意力涣散、记性变差、皮肤暗沉。再后来，体检单上开始出现一些你念不顺的指标。</p>\n<p>睡眠不是「关机」，而是大脑在清理代谢废物、巩固记忆、调节激素。你欠下的每一小时，身体都记着账。</p>\n<p>最危险的是，熬夜会让人产生一种「我还能撑」的错觉。咖啡因掩盖了困意，却没有补上修复。</p>\n<p>如果已经作息紊乱，别一下子逼自己十点睡。先把起床时间固定下来，白天多见光，晚上少看屏幕，让生物钟慢慢回来。</p>\n<p><span class=\"fan-ans-last__text\">熬夜不是在偷时间，是在向未来借精力，而且利息很高。</span></p>","author_bio":"睡眠与健康科普","avatar":"","avatar_seed":6,"verified":false,"collects":1890,"comment_count":236,"listeners":15}');
INSERT INTO fan_answers VALUES('a4','q4','如何评价小米 15 Ultra 的影像系统？','数码小王子','这一代的长焦终于从能拍到变成了愿意用。',2108,'published','2026-12-01T06:35:04.277Z','{"content":"<p>先说结论：这一代的长焦终于从「能拍到」变成了「愿意用」。</p>\n<p>白天的主摄依旧是稳的，色彩偏克制，不讨好但耐看。真正让我意外的是潜望长焦，在 5 倍以内，细节和纯净度都达到了可用的水平。</p>\n<p>夜景是分水岭。高光压得住，暗部有细节，但遇到复杂光源时仍会出现轻微的涂抹。视频防抖进步明显，手持走拍终于不用像端着一碗水。</p>\n<p>缺点也有：高倍变焦的算法痕迹重，人像模式边缘偶尔翻车，机身重量对长时间拍摄不友好。</p>\n<p>如果你追求的是「随手拍就能发」，它足够好；如果你追求的是专业创作，它仍然是一台手机，不是相机。</p>\n<p><span class=\"fan-ans-last__text\">影像旗舰的真正门槛，不是参数，而是让你愿意多拍。</span></p>","author_bio":"数码评测编辑","avatar":"","avatar_seed":1,"verified":true,"collects":736,"comment_count":154,"listeners":4}');
INSERT INTO fan_answers VALUES('a5','q5','有哪些适合大学生的高质量免费学习资源？','学习委员','免费资源从来不缺，缺的是用起来的路径。',1786,'published','2026-11-30T05:35:04.283Z','{"content":"<p>先说一个反常识的结论：免费资源从来不缺，缺的是「用起来」的路径。</p>\n<p>第一类是国家精品课程和高校公开课。它们结构完整、体系扎实，适合系统补基础，但不适合碎片时间。</p>\n<p>第二类是开源文档和官方教程。学编程、学软件，优先看官方文档，比二手教程准确得多。</p>\n<p>第三类是图书馆的数据库和馆际互借。很多同学四年都没用过学校的数据库，这是最可惜的免费资源。</p>\n<p>最后，别把收藏当成学习。选一个当下真正要解决的问题，带着问题去找资源，学完立刻做一个小产出。</p>\n<p><span class=\"fan-ans-last__text\">免费的资源最贵的地方，是你以为收藏了就等于学会了。</span></p>","author_bio":"把学习资源真正用起来","avatar":"","avatar_seed":3,"verified":false,"collects":2402,"comment_count":91,"listeners":11}');
INSERT INTO fan_answers VALUES('a6','q6','为什么越来越多的人开始选择「极简生活」？','麦子','极简不是把东西扔光，而是把注意力转向使用。',963,'published','2026-11-29T04:35:04.289Z','{"content":"<p>极简生活流行，不是因为大家突然不爱买东西了，而是因为「拥有」带来的快乐越来越短。</p>\n<p>物品需要空间、时间和注意力去维护。买得越多，整理、清洁、做决定的成本越高。很多人不是被工作累垮的，是被日常生活里无数个小决定累垮的。</p>\n<p>极简不是把东西扔光，而是把注意力从「拥有」转向「使用」。留下真正会用的，剩下的让它们去更需要的人那里。</p>\n<p>它也不只是物品的极简。减少无效社交、关闭不必要的通知、退出无意义的群聊，都是在给生活腾地方。</p>\n<p><span class=\"fan-ans-last__text\">真正的极简，是让每一件留下的东西，都有被留下的理由。</span></p>","author_bio":"极简生活实践者","avatar":"","avatar_seed":7,"verified":false,"collects":688,"comment_count":72,"listeners":3}');
INSERT INTO fan_answers VALUES('a7','q7','普通人如何建立自己的知识管理体系？','白板先生','先别急着选工具，核心是取和用。',1520,'published','2026-11-28T03:35:04.295Z','{"content":"<p>先别急着选工具。知识管理的核心不是「存」，而是「取」和「用」。</p>\n<p>一个最简可行的闭环是：输入—加工—输出。输入时只收真正相关的信息；加工时用自己的话写一句话摘要；输出时把它放进一个真实的场景里用一次。</p>\n<p>我自己的做法是每周写一篇 500 字的复盘，只回答三个问题：这周学到了什么？哪件事做错了？下周要改什么？半年后回看，比任何笔记软件都清楚。</p>\n<p>工具可以从简：一个文档、一个待办、一个搜索。工具越复杂，维护成本越高。真正需要训练的是判断力，不是收藏夹的容量。</p>\n<p><span class=\"fan-ans-last__text\">知识只有被用过一次，才会真正变成你的。</span></p>","author_bio":"知识管理 / 长期主义","avatar":"","avatar_seed":5,"verified":false,"collects":1993,"comment_count":63,"listeners":6}');
INSERT INTO fan_answers VALUES('a8','q8','旅行真的能让人找到自我吗？','阿澈','旅行不会自动改变一个人，它只是把你拎出来。',2680,'published','2026-12-04T02:35:04.301Z','{"content":"<p>旅行不会自动让人找到自我，它只是把你从熟悉的环境里拎出来，让你暂时不用扮演原来的角色。</p>\n<p>在陌生的城市里，你会重新注意到一些小事：早餐摊的热气、路边树的影子、陌生人一句随口的指路。这些细节会让你意识到，生活还有别的可能。</p>\n<p>但旅行也有幻觉。很多人把「换个地方」当成「换个自己」，回来之后问题还在，只是账单变长了。</p>\n<p>真正有用的旅行，是带着一个问题出发，带着一个答案回来。哪怕答案只是「我不想再这样生活了」，也是一次真实的移动。</p>\n<p><span class=\"fan-ans-last__text\">旅行的意义不在远方，而在你回来之后，愿意改变的那一点点。</span></p>","author_bio":"旅行写作 / 自由职业","avatar":"","avatar_seed":0,"verified":false,"collects":1105,"comment_count":187,"listeners":9}');
INSERT INTO fan_answers VALUES('a9','q9','有哪些适合通勤路上听的高质量播客？','林深','通勤是一天里少有的不被打扰的时间。',432,'published','2026-12-03T06:35:04.307Z','{"content":"<p>通勤是一天里少有的不被打扰的时间。</p>","author_bio":"社区答主","avatar":"","avatar_seed":0,"verified":false,"collects":0,"comment_count":0,"listeners":0}');
INSERT INTO fan_answers VALUES('a10','q10','如何在大学期间建立稳定的作息？','苏黎','固定起床时间比固定睡觉时间更重要。',657,'published','2026-12-02T05:35:04.309Z','{"content":"<p>固定起床时间比固定睡觉时间更重要。</p>","author_bio":"社区答主","avatar":"","avatar_seed":0,"verified":false,"collects":0,"comment_count":0,"listeners":0}');
INSERT INTO fan_answers VALUES('a11','q11','为什么有些人对咖啡因特别敏感？','山海','咖啡因的代谢速度和基因有关。',892,'pending','2026-12-01T04:35:04.311Z','{"content":"<p>咖啡因的代谢速度和基因有关。</p>","author_bio":"社区答主","avatar":"","avatar_seed":0,"verified":false,"collects":0,"comment_count":0,"listeners":0}');
INSERT INTO fan_answers VALUES('a12','q12','有哪些低成本提升幸福感的小事？','阿暖','晒太阳、散步、认真吃一顿饭。',1204,'pending','2026-11-30T03:35:04.313Z','{"content":"<p>晒太阳、散步、认真吃一顿饭。</p>","author_bio":"社区答主","avatar":"","avatar_seed":0,"verified":false,"collects":0,"comment_count":0,"listeners":0}');
CREATE TABLE IF NOT EXISTS "fan_users" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  bio TEXT,
  posts INTEGER DEFAULT 0,
  followers INTEGER DEFAULT 0,
  status TEXT DEFAULT 'normal',
  reg_time TEXT,
  data TEXT
);
INSERT INTO fan_users VALUES('u1','林深','心理学硕士 · 专注自我成长',86,2048,'normal','2025-03-12','{"avatar_seed":0}');
INSERT INTO fan_users VALUES('u2','王盐','互联网从业者 · 高赞答主',124,5320,'normal','2024-11-03','{"avatar_seed":0}');
INSERT INTO fan_users VALUES('u3','青夜','清风烈阳秋，谁人道我忧。',12,980,'normal','2026-01-18','{"avatar_seed":0}');
INSERT INTO fan_users VALUES('u4','一派西山千古秀','语言爱好者 · 琢磨词与词之间的缝隙',34,1270,'normal','2025-09-05','{"avatar_seed":0}');
INSERT INTO fan_users VALUES('u5','睡前研究所','睡眠与健康科普',57,3012,'normal','2025-06-21','{"avatar_seed":0}');
INSERT INTO fan_users VALUES('u6','数码小王子','数码评测编辑',45,1880,'normal','2024-12-14','{"avatar_seed":0}');
INSERT INTO fan_users VALUES('u7','广告投放小号','批量发布广告内容',12,3,'banned','2026-08-15','{"avatar_seed":0}');
INSERT INTO fan_users VALUES('u8','灌水机器人','自动回复与刷屏',27,1,'banned','2026-07-28','{"avatar_seed":0}');
INSERT INTO fan_users VALUES('u9','阿澈','旅行写作 · 自由职业',23,760,'normal','2026-02-09','{"avatar_seed":0}');
INSERT INTO fan_users VALUES('u10','顾学长','健身教练 · 力量训练入门',31,1420,'normal','2025-10-30','{"avatar_seed":0}');
CREATE TABLE IF NOT EXISTS "fan_comments" (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  answer_id TEXT,
  name TEXT,
  text TEXT,
  time TEXT
);
INSERT INTO fan_comments VALUES(1,'a1','阿澈','说得真好，尤其是“别把生活当成考试”这一句。','2026-12-04T11:02:00');
INSERT INTO fan_comments VALUES(2,'a1','山海','第五点被击中了，最近正在重新学一门乐器。','2026-12-04T11:25:00');
INSERT INTO fan_comments VALUES(3,'a1','麦子','把时间留给重要的人，今晚就给爸妈打个电话。','2026-12-04T12:10:00');
INSERT INTO fan_comments VALUES(4,'a1','小满','收藏了，焦虑的时候拿出来读一遍。','2026-12-04T12:46:00');
INSERT INTO fan_comments VALUES(5,'a2','阿澈','翻译那段说得好，语言真的是经验，不是词典。','2026-12-04T11:10:00');
INSERT INTO fan_comments VALUES(6,'a2','麦子','「Q弹」这个词我也找过很久，最后发现只能意会。','2026-12-04T11:42:00');
INSERT INTO fan_comments VALUES(7,'a3','山海','看完立刻把手机放到了客厅。','2026-12-04T10:05:00');
INSERT INTO fan_comments VALUES(8,'a3','小满','固定起床时间比强迫自己早睡更可行。','2026-12-04T10:48:00');
INSERT INTO fan_comments VALUES(9,'a4','沈一舟','长焦那段很真实，能拍到和愿意用是两回事。','2026-12-04T09:18:00');
INSERT INTO fan_comments VALUES(10,'a4','林深','重量确实是问题，旅游一天手腕会酸。','2026-12-04T09:50:00');
INSERT INTO fan_comments VALUES(11,'a5','阿澈','图书馆数据库真的被低估了，写论文时救命。','2026-12-04T08:32:00');
INSERT INTO fan_comments VALUES(12,'a5','顾学长','输出那点太重要，学完不用等于没学。','2026-12-04T09:04:00');
INSERT INTO fan_comments VALUES(13,'a6','苏黎','极简不是扔东西，是减少做决定的次数。','2026-12-03T22:12:00');
INSERT INTO fan_comments VALUES(14,'a6','麦子','关掉不必要的通知之后，整个人轻松了。','2026-12-03T22:46:00');
INSERT INTO fan_comments VALUES(15,'a7','林晚晴','每周 500 字复盘，准备从这周开始试。','2026-12-03T21:20:00');
INSERT INTO fan_comments VALUES(16,'a7','王盐','工具越简单越能坚持，这句话太对了。','2026-12-03T21:52:00');
INSERT INTO fan_comments VALUES(17,'a8','阿暖','带着问题出发，这句写进旅行清单了。','2026-12-03T20:15:00');
INSERT INTO fan_comments VALUES(18,'a8','川页','回来之后愿意改变一点点，才是真的。','2026-12-03T20:48:00');
CREATE TABLE IF NOT EXISTS "fan_admins" (
  username TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  created_at TEXT
);
INSERT INTO fan_admins VALUES('admin','4abd5d02a26db3fd9dd697f7381f4872295b59f5e2b224c510e5324aedbefea1','2026-12-04T06:35:04.338Z');
CREATE TABLE IF NOT EXISTS "fan_accounts" (
  account TEXT PRIMARY KEY,
  name TEXT,
  password_hash TEXT,
  phone TEXT,
  email TEXT,
  created_at TEXT
);
DELETE FROM sqlite_sequence;
INSERT INTO sqlite_sequence VALUES('fan_comments',18);
COMMIT;
