/* ============================================================
 * 默认题库（来自 IMA 知识库「商务英语知识库」整理）
 *  - BANK_TERMS    : 词汇卡（BEC 100 核心词精选 + 行业术语）
 *  - BANK_SENTENCES: 听力/口语/出题 句子库（新造船 100 表达精选）
 *  - BANK_DIALOGUES: 对话练习库（商务英语 30 段核心对话精选）
 * 说明：AI 出题时优先在本库按主题检索，命中直接用，未命中才调用模型生成，节省 tokens。
 * 来源：商务英语知识库 / 小福蝶语研 / 船舶与海工英语（均已注明出处，仅供学习）
 * ============================================================ */
window.BANK_TERMS = [
  // 商务·战略管理
  { term: "acquire", zh: "v. 收购；获得", ex: "The company plans to acquire its smaller competitor to expand its market share.", cat: "商务·战略管理" },
  { term: "allocate", zh: "v. 分配；配置", ex: "We need to allocate more resources to the R&D department.", cat: "商务·战略管理" },
  { term: "assess", zh: "v. 评估；评定", ex: "It is difficult to assess the long-term effects of this new policy.", cat: "商务·战略管理" },
  { term: "benchmark", zh: "n. 基准；参照标准", ex: "We use our competitors' prices as a benchmark for our pricing strategy.", cat: "商务·战略管理" },
  { term: "collaborate", zh: "v. 合作；协作", ex: "We are looking for opportunities to collaborate with local suppliers.", cat: "商务·战略管理" },
  { term: "delegate", zh: "v. 授权；委托", ex: "Managers must learn to delegate tasks effectively to their subordinates.", cat: "商务·战略管理" },
  { term: "diversify", zh: "v. 使多样化；多元化", ex: "The company decided to diversify its product range to reduce risk.", cat: "商务·战略管理" },
  { term: "implement", zh: "v. 实施；执行", ex: "It is crucial to implement the new safety regulations immediately.", cat: "商务·战略管理" },
  { term: "integrate", zh: "v. 整合；使结合", ex: "The new software will integrate seamlessly with our existing systems.", cat: "商务·战略管理" },
  { term: "liaise", zh: "v. 联络；联系", ex: "My job is to liaise between the sales department and the production team.", cat: "商务·战略管理" },
  { term: "monitor", zh: "v. 监控；监测", ex: "We need to monitor the progress of the project closely.", cat: "商务·战略管理" },
  { term: "outsource", zh: "v. 外包", ex: "Many companies choose to outsource their IT support to cut costs.", cat: "商务·战略管理" },
  { term: "prioritize", zh: "v. 优先考虑；排序", ex: "Customer satisfaction must be prioritized above everything else.", cat: "商务·战略管理" },
  { term: "restructure", zh: "v. 重组；调整结构", ex: "The board announced plans to restructure the organization.", cat: "商务·战略管理" },
  { term: "streamline", zh: "v. 精简；提高效率", ex: "The goal is to streamline the production process and save time.", cat: "商务·战略管理" },
  { term: "supervise", zh: "v. 监督；管理", ex: "She was hired to supervise a team of ten employees.", cat: "商务·战略管理" },
  { term: "sustain", zh: "v. 维持；保持", ex: "We need to find ways to sustain our growth in the global market.", cat: "商务·战略管理" },
  { term: "vision", zh: "n. 愿景；构想", ex: "The CEO presented his vision for the company's future at the meeting.", cat: "商务·战略管理" },
  // 商务·财务
  { term: "annual", zh: "adj. 每年的；年度的", ex: "The board meeting will discuss the annual budget for next year.", cat: "商务·财务" },
  { term: "asset", zh: "n. 资产；财产", ex: "Intellectual property is considered a valuable intangible asset.", cat: "商务·财务" },
  { term: "audit", zh: "n. 审计；查账", ex: "The external audit revealed some discrepancies in the accounts.", cat: "商务·财务" },
  { term: "budget", zh: "n. 预算 v. 做预算", ex: "We have to cut costs to stay within the budget.", cat: "商务·财务" },
  { term: "capital", zh: "n. 资金；资本", ex: "The startup is seeking venture capital to fund its expansion.", cat: "商务·财务" },
  { term: "forecast", zh: "v./n. 预测；预报", ex: "Economists forecast a recovery in the housing market next year.", cat: "商务·财务" },
  { term: "invoice", zh: "n. 发票 v. 开发票", ex: "Please send us the invoice so we can arrange payment.", cat: "商务·财务" },
  { term: "revenue", zh: "n. 收入；营收", ex: "The company's annual revenue increased by 20% last year.", cat: "商务·财务" },
  { term: "tariff", zh: "n. 关税", ex: "The government imposed high tariffs on imported steel.", cat: "商务·财务" },
  { term: "transaction", zh: "n. 交易；业务", ex: "All online transactions are secure and encrypted.", cat: "商务·财务" },
  // 商务·市场销售
  { term: "brand", zh: "n. 品牌 v. 打品牌", ex: "Building a strong brand identity takes time and consistency.", cat: "商务·市场销售" },
  { term: "campaign", zh: "n. 活动；战役", ex: "The advertising campaign was a huge success, boosting sales by 30%.", cat: "商务·市场销售" },
  { term: "consumer", zh: "n. 消费者", ex: "We need to understand consumer behavior before launching the product.", cat: "商务·市场销售" },
  { term: "customize", zh: "v. 定制；定做", ex: "Customers can customize their laptops according to their needs.", cat: "商务·市场销售" },
  { term: "launch", zh: "v./n. 发布；推出", ex: "The company will launch its new software next month.", cat: "商务·市场销售" },
  { term: "loyalty", zh: "n. 忠诚；忠心", ex: "The company has a rewards program to encourage customer loyalty.", cat: "商务·市场销售" },
  { term: "promote", zh: "v. 促销；晋升", ex: "We are offering a free gift to promote sales of this product.", cat: "商务·市场销售" },
  { term: "quote", zh: "v. 报价 n. 报价单", ex: "Please quote your best price for 1000 units.", cat: "商务·市场销售" },
  { term: "segment", zh: "n. 细分市场；部分", ex: "The youth segment is our main target audience.", cat: "商务·市场销售" },
  // 商务·职场沟通
  { term: "agenda", zh: "n. 议程；待办事项", ex: "Is there anything else we need to add to the meeting agenda?", cat: "商务·职场沟通" },
  { term: "candidate", zh: "n. 候选人；求职者", ex: "We interviewed five candidates for the position.", cat: "商务·职场沟通" },
  { term: "consensus", zh: "n. 共识", ex: "It is difficult to reach a consensus on this issue.", cat: "商务·职场沟通" },
  { term: "criteria", zh: "n. 标准；准则", ex: "What are the main criteria for selecting a supplier?", cat: "商务·职场沟通" },
  { term: "deadline", zh: "n. 截止日期", ex: "We must submit the report by the deadline, which is Friday.", cat: "商务·职场沟通" },
  { term: "draft", zh: "n. 草稿 v. 起草", ex: "Please review the first draft of the proposal.", cat: "商务·职场沟通" },
  { term: "feedback", zh: "n. 反馈", ex: "We welcome feedback from our customers to improve our service.", cat: "商务·职场沟通" },
  { term: "interview", zh: "n./v. 面试；采访", ex: "The job interview will be conducted in English.", cat: "商务·职场沟通" },
  { term: "negotiate", zh: "v. 谈判；协商", ex: "The two sides are meeting to negotiate a peace treaty.", cat: "商务·职场沟通" },
  { term: "obligation", zh: "n. 义务；责任", ex: "We have a legal obligation to protect customer data.", cat: "商务·职场沟通" },
  { term: "recruit", zh: "v. 招聘；招募", ex: "The company is looking to recruit more graduates this year.", cat: "商务·职场沟通" },
  { term: "resume", zh: "n. 简历", ex: "Please send your resume and a cover letter to the HR department.", cat: "商务·职场沟通" },
  { term: "verify", zh: "v. 核实；查证", ex: "The bank needs to verify your identity before opening an account.", cat: "商务·职场沟通" },
  { term: "confidential", zh: "adj. 机密的", ex: "Please keep this information strictly confidential.", cat: "商务·职场沟通" }
];

/* 听力/口语/出题 句子库（新造船 100 表达精选，行业相关度高） */
window.BANK_SENTENCES = [
  { text: "From the shipyard's perspective, the coating defect was caused by unqualified steel surface.", zh: "站在船厂角度，涂装缺陷源于钢板表面预处理不达标。", cat: "行业·表达观点" },
  { text: "We need to carry out full rectification of sea trial non-conformities before delivery.", zh: "我们需要在交船前对试航不合格项实施全面整改。", cat: "行业·整改" },
  { text: "Could you clarify the owner's standard for hold blasting grade?", zh: "能否说明贵司认可的货舱冲砂等级标准？", cat: "行业·检验" },
  { text: "We will submit the revised quotation within two working days.", zh: "我方两个工作日内递交修订版报价单。", cat: "行业·报价" },
  { text: "The delay was caused by unexpected logistics issues; we'll compensate with a 3% discount.", zh: "延迟由突发物流问题导致，我方将给予 3% 折扣补偿。", cat: "行业·歉意" },
  { text: "Let's circle back to the payment clause after we finish the drawing discussion.", zh: "图纸议题结束后我们再回头商议付款条款。", cat: "行业·会议" },
  { text: "We're facing a major challenge of delayed main engine shipment.", zh: "我方正面临主机发货延期的重大难题。", cat: "行业·问题" },
  { text: "Please keep this information strictly confidential.", zh: "请对这些信息严格保密。", cat: "行业·通用" },
  { text: "We appreciate your flexibility on the vessel delivery date.", zh: "非常感谢贵司在交船时间上给予通融。", cat: "行业·感谢" },
  { text: "We cannot shorten the vacuum test duration.", zh: "真空试验时长无法缩短。", cat: "行业·检验" },
  { text: "We need a joint solution to handle sea trial non-conformities.", zh: "我们需要共同商议方案处理试航不合格项。", cat: "行业·整改" },
  { text: "Our core goal is to complete all rectifications before the scheduled sea trial.", zh: "我方核心目标是试航前完成全部缺陷整改。", cat: "行业·计划" },
  { text: "We're working towards meeting the contracted delivery deadline.", zh: "我方正全力推进施工，保障合同约定交船节点。", cat: "行业·计划" },
  { text: "We hope to obtain full classification society approval within 10 days.", zh: "我方期望 10 日内拿到船级社全部批复文件。", cat: "行业·检验" },
  { text: "We respectfully disagree with delaying the second installment payment.", zh: "恕我难以认同二期船款延期支付的提议。", cat: "行业·异议" },
  { text: "It's worth noting that sea trial defects need full rectification before delivery.", zh: "值得注意：试航缺陷必须全部整改完毕方可交船。", cat: "行业·整改" },
  { text: "Let's get started with the weekly newbuilding progress review.", zh: "我们开始本周船舶建造进度复盘会议。", cat: "行业·会议" },
  { text: "There may be another explanation for the delay of main engine shipment.", zh: "主机发货延期或许存在其他客观原因。", cat: "行业·问题" }
];

/* 对话练习库（商务英语 30 段核心对话精选） */
window.BANK_DIALOGUES = [
  {
    title: "商务接待 Reception", cat: "接待",
    lines: [
      { role: "A", en: "Welcome to our company. I'm Lily, the marketing manager. How was your journey?", zh: "欢迎来到我们公司。我是市场部经理莉莉，您旅途还顺利吗？" },
      { role: "B", en: "Good morning, Lily! It was quite smooth. Thank you for coming to pick me up.", zh: "早上好，莉莉！旅途很顺利，感谢您来接我。" },
      { role: "A", en: "In 15 minutes. Let's go to the meeting room after you finish your tea.", zh: "15分钟后。您喝完茶我们就去会议室。" }
    ]
  },
  {
    title: "合作洽谈 Cooperation", cat: "谈判",
    lines: [
      { role: "A", en: "We're interested in your new product line. Could you provide more details about the pricing and delivery time?", zh: "我们对贵司新产品线很感兴趣，能否提供定价和交货期细节？" },
      { role: "B", en: "Sure. The unit price is $120, and delivery takes 3-4 weeks after payment.", zh: "当然。单价120美元，付款后3-4周交货。" },
      { role: "A", en: "Is L/C acceptable? It's more secure for both sides.", zh: "信用证可以吗？这对双方都更安全。" }
    ]
  },
  {
    title: "会议沟通 Meeting", cat: "会议",
    lines: [
      { role: "A", en: "Let's start today's meeting. First, let's review the sales performance of last quarter.", zh: "我们开始今天的会议。首先回顾上季度销售业绩。" },
      { role: "B", en: "Last quarter, our sales increased by 12% compared with the previous quarter.", zh: "上季度销售额环比增长12%。" },
      { role: "A", en: "Great. Any challenges we faced?", zh: "很好，我们遇到了哪些挑战？" }
    ]
  },
  {
    title: "投诉处理 Complaint", cat: "投诉",
    lines: [
      { role: "A", en: "I'm calling to complain about the batch of goods we received last week. Many products are defective.", zh: "我打电话投诉上周收到的那批货，很多产品有瑕疵。" },
      { role: "B", en: "Could you provide the order number and specific details of the defects?", zh: "能否提供订单号和瑕疵具体细节？" },
      { role: "B", en: "We'll arrange a replacement within 7 days and cover all shipping costs.", zh: "我们会在7天内安排换货，并承担所有运费。" }
    ]
  },
  {
    title: "价格谈判 Price Negotiation", cat: "谈判",
    lines: [
      { role: "A", en: "Your quotation is higher than we expected. Could you adjust it a bit?", zh: "贵司报价比预期高，能稍微调整一下吗？" },
      { role: "B", en: "If you can increase the order quantity by 30%, we can reduce the price by 5%.", zh: "若订单量增加30%，我们可以降价5%。" },
      { role: "A", en: "30% is too much. How about 20% increase with a 4% discount?", zh: "30%太多了，增加20%订单量，降价4%怎么样？" }
    ]
  },
  {
    title: "合同相关 Contract", cat: "合同",
    lines: [
      { role: "A", en: "We've reviewed the contract draft. There are a few clauses we need to modify.", zh: "我们已审阅合同草案，有几个条款需要修改。" },
      { role: "B", en: "Could you specify which clauses? We're willing to negotiate reasonable modifications.", zh: "能具体说明哪些条款吗？我们愿协商合理修改。" },
      { role: "A", en: "Clause 5 about the liability for breach of contract is too strict.", zh: "关于违约责任的第5条太严格了。" }
    ]
  }
];
