/* 内置阀门 QA 术语库：term 英文 / zh 中文 / ex 例句 / cat 分类 */
window.TERMS = [
  // 标准与规范
  { term: "API 6D", zh: "管线阀门规范（闸阀/球阀/止回阀）", ex: "This ball valve is manufactured per API 6D.", cat: "标准规范" },
  { term: "API 600", zh: "法兰及对焊钢制闸阀", ex: "API 600 covers steel gate valves.", cat: "标准规范" },
  { term: "API Q1", zh: "石油天然气行业质量管理体系", ex: "Our QMS is certified to API Q1.", cat: "标准规范" },
  { term: "ISO 9001", zh: "质量管理体系（通用）", ex: "We are ISO 9001:2015 certified.", cat: "标准规范" },
  { term: "ASME", zh: "美国机械工程师学会规范", ex: "The pressure boundary follows ASME VIII.", cat: "标准规范" },
  { term: "EN 10204 3.1", zh: "材料检验证书（厂检）", ex: "We provide MTC per EN 10204 3.1.", cat: "标准规范" },
  { term: "NACE MR0175", zh: "抗硫化物应力开裂（酸性环境）", ex: "Material meets NACE MR0175 for sour service.", cat: "标准规范" },
  { term: "ASTM A216 WCB", zh: "铸钢阀体常用材料牌号", ex: "Body material is ASTM A216 WCB.", cat: "标准规范" },
  // 检验与试验
  { term: "hydrostatic test", zh: "水压试验", ex: "Shell hydrostatic test at 1.5 times PN passed.", cat: "检验试验" },
  { term: "pneumatic test", zh: "气压试验", ex: "Pneumatic seat test per customer spec.", cat: "检验试验" },
  { term: "NDT", zh: "无损检测", ex: "Weld joints inspected by RT and MT.", cat: "检验试验" },
  { term: "radiographic test (RT)", zh: "射线检测", ex: "RT was performed on all butt welds.", cat: "检验试验" },
  { term: "ultrasonic test (UT)", zh: "超声检测", ex: "UT found no internal defects.", cat: "检验试验" },
  { term: "magnetic particle test (MT)", zh: "磁粉检测", ex: "MT is applied on the machined surfaces.", cat: "检验试验" },
  { term: "penetrant test (PT)", zh: "渗透检测", ex: "PT revealed no surface cracks.", cat: "检验试验" },
  { term: "visual inspection (VT)", zh: "目视检验", ex: "VT was done on all pressure-retaining parts.", cat: "检验试验" },
  { term: "dimensional inspection", zh: "尺寸检验", ex: "Dimensional check against the drawing.", cat: "检验试验" },
  { term: "PMI", zh: "材质成分确认", ex: "PMI verified the alloy grade on site.", cat: "检验试验" },
  { term: "salt spray test", zh: "盐雾试验（涂层耐腐蚀）", ex: "Coating failed the 480-hour salt spray test.", cat: "检验试验" },
  { term: "hardness test", zh: "硬度测试", ex: "Brinell hardness is within spec.", cat: "检验试验" },
  { term: "Charpy impact test", zh: "夏比冲击试验", ex: "Charpy impact at -46°C accepted.", cat: "检验试验" },
  { term: "seat leakage", zh: "阀座泄漏", ex: "Zero seat leakage observed.", cat: "检验试验" },
  // 文件与报告
  { term: "MTC / MTR", zh: "材质合格证 / 材料试验报告", ex: "Mill test report attached for review.", cat: "文件报告" },
  { term: "CoC", zh: "合格证书", ex: "CoC issued after final inspection.", cat: "文件报告" },
  { term: "ITP", zh: "检验试验计划", ex: "ITP signed by TPI before production.", cat: "文件报告" },
  { term: "NCR", zh: "不合格品报告", ex: "NCR raised for oversized stem diameter.", cat: "文件报告" },
  { term: "8D report", zh: "8 步问题解决报告", ex: "8D report submitted within 48 hours.", cat: "文件报告" },
  { term: "RFI", zh: "报检申请", ex: "Please find RFI for pre-shipment inspection.", cat: "文件报告" },
  { term: "WPS / PQR", zh: "焊接工艺规程 / 工艺评定", ex: "All welders are qualified to the WPS.", cat: "文件报告" },
  { term: "TPI", zh: "第三方检验员", ex: "TPI witnessed the hydrostatic test.", cat: "文件报告" },
  // 质量工具
  { term: "root cause", zh: "根本原因", ex: "Root cause identified as uneven coating thickness.", cat: "质量工具" },
  { term: "CAPA", zh: "纠正与预防措施", ex: "CAPA opened to prevent recurrence.", cat: "质量工具" },
  { term: "FMEA", zh: "失效模式与影响分析", ex: "FMEA was updated for the new process.", cat: "质量工具" },
  { term: "SPC", zh: "统计过程控制", ex: "SPC charts monitor the machining process.", cat: "质量工具" },
  { term: "Cpk", zh: "过程能力指数", ex: "Cpk dropped below 1.33 this month.", cat: "质量工具" },
  { term: "control chart", zh: "控制图", ex: "The control chart shows the process is stable.", cat: "质量工具" },
  // 追溯与缺陷
  { term: "heat number", zh: "炉号", ex: "Each casting is tagged with its heat number.", cat: "追溯缺陷" },
  { term: "lot / batch number", zh: "批号", ex: "Batch records ensure traceability.", cat: "追溯缺陷" },
  { term: "traceability", zh: "可追溯性", ex: "Full traceability from melt to shipment.", cat: "追溯缺陷" },
  { term: "rework", zh: "返工", ex: "10 pcs were sent to rework.", cat: "追溯缺陷" },
  { term: "scrap", zh: "报废", ex: "2 pcs were scrapped due to cracks.", cat: "追溯缺陷" },
  { term: "deviation", zh: "偏离（让步接收申请）", ex: "Deviation requested for 0.2 mm oversize.", cat: "追溯缺陷" },
  { term: "porosity", zh: "气孔", ex: "No porosity found by RT.", cat: "追溯缺陷" },
  { term: "crack", zh: "裂纹", ex: "No crack indication by MT.", cat: "追溯缺陷" },
  { term: "nonconformance", zh: "不合格", ex: "The nonconformance was contained immediately.", cat: "追溯缺陷" }
];

/* 听力/口语练习句 */
window.SENTENCES = [
  "The shell hydrostatic test was performed at 1.5 times the rated pressure.",
  "We provide the material test certificate per EN 10204 3.1.",
  "Each casting is tagged with its heat number for full traceability.",
  "The coating failed the 480-hour salt spray test.",
  "We have launched an 8D investigation and will share the root cause within 48 hours.",
  "All welders are qualified to the approved WPS.",
  "Zero seat leakage was observed during the pneumatic test.",
  "The affected lot has been segregated to prevent mixing."
];
