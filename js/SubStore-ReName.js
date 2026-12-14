/**
 * =============================================================================
 * 脚本名称：Sub-Store 节点重命名脚本 (SubStore-ReName.js)
 * 版本：4.12.1
 * 更新日期：2026-12-14
 *
 * 适用环境：Sub-Store「脚本操作」（包括通过 Surge 模块运行的 Sub-Store）。
 *
 * 功能概览：
 * - 识别每个节点的地区，统一改名为「机场名 旗帜 地区名 序号」这类格式，
 *   同地区节点自动聚拢并连续编号（01、02、03……）。
 * - 地区识别四层兜底：①节点名（中文/英文/国旗/城市名/俗称/俄语等本地语）
 *   ②server 主机名（国家码、IATA 机场码、城市词、国家顶级域，按分数取最优）
 *   ③MMDB 按 IP 查（需 geo=1 且 Sub-Store 已配置 MMDB）。
 * - 可提取保留：自定义关键词、倍率、测速、解锁标签、固定线路标识。
 * - 可清理订阅提示节点、过滤大陆节点（跨境中转节点保留并标注「中转」）、去重。
 *
 * 使用方式：
 * 在 Sub-Store 订阅的「节点操作」里添加「脚本操作」，填入本脚本链接，
 * 参数写在链接 # 后面，多个参数用 & 连接，例如：
 * https://raw.githubusercontent.com/IBL3ND/js/refs/heads/main/SubStore-ReName.js#name=机场名&flag=1
 * 注意：①节点操作总开关要打开；②不要再另外加 Sub-Store 自带的「国旗」操作，
 * 否则国旗会被移除、脚本识别不到；③预览前记得勾「关闭缓存」，
 * 不然 Sub-Store 还用旧版脚本。
 *
 * 布尔参数：写 =1 或 =true 为启用，=0 或不写为关闭。
 *
 * 【地区识别】
 * - in=zh|en|quan|flag：节点名里地区是什么格式（中文/英文缩写/英文全称/国旗）。
 *   默认自动识别，一般不用填；只有识别不准时才指定。指定后只认该格式，
 *   别名兜底关闭（server 推断仍受 srv 控制）。
 * - out=zh|en|quan|flag：输出地区格式，默认 zh（中文，如「香港」）；
 *   en 出 HK，quan 出 Hong Kong，flag 出 🇭🇰。
 * - srv=0：关闭 server 主机名推断，只按节点名判地区（默认开启推断）。
 * - geo=1：节点名和 server 都判不出时，用 MMDB 按 IP 兜底。
 *   仅当 Sub-Store 已配置 SUB_STORE_MMDB_COUNTRY_PATH 时生效，否则自动跳过。
 * - nm=1：保留识别不出地区的节点（只加机场名前缀，不编号）；默认直接删除。
 *
 * 【命名格式】
 * - name=机场名：加在节点名最前面作前缀。不填则没有前缀。
 * - flag=1：加国旗。有 name 时顺序为「机场名 旗帜 地区名 序号」，
 *   无 name 时旗帜在最前。台湾旗显示为 🇨🇳。out=flag 时不重复加。
 * - nf=1：旗帜提到机场名之前，顺序为「旗帜 机场名 地区名 序号」。
 * - fgf=分隔符：各段之间的分隔符，默认空格；fgf=0 为无分隔符；
 *   其他值原样使用，如 fgf=- 出「机场-🇭🇰-香港-01」。
 * - sn=分隔符：地区名与序号之间的分隔符，默认与 fgf 相同；
 *   sn=- 出「香港-01」，sn=0 出「香港01」。
 * - one=1：某地区只有一个节点时去掉 01 序号，出「机场 🇯🇵 日本」。
 * - xy=1：在地区名后标注 IP 协议版本，出「香港 V6 01」「香港 V4 01」。
 *   判定顺序：域名解析盖的 _IPv6 字段 → _IPv4 字段 → server 是 IPv6 地址
 *   → 原名含 V6/IPv6 → 其余算 V4。配合用法：先在节点操作里加一条
 *   Sub-Store 原生「域名解析」（类型选 IPv6），再挂本脚本加 xy=1。
 * - xysv=1：保留「域名解析」替换后的 IP 作 server。默认会还原成原域名，
 *   避免把 CDN 域名钉死成单个 IP；只有确实想要 IP 直连时才加。
 *
 * 【保留提取】（从原节点名里提取信息拼到新名后面）
 * - blkey=A+B>C：保留自定义关键词，多个用 + 连接，区分大小写。
 *   写「原词>新词」可改名，如 blkey=GPT>ChatGPT+NF 表示保留 GPT 并改名为
 *   ChatGPT，同时保留 NF。
 * - blgd=1：保留固定线路标识，如 IPLC、IEPL、家宽、商宽、游戏、专线、
 *   核心、边缘、UDP、GPT 等，多个标识全部保留。
 * - bl=1：保留倍率，显示为 2×、0.5×（1 倍不显示）。
 * - blbz=1：倍率显示为「2倍率」写法；与 bl 同时开时以 blbz 为准。
 * - blcs=1：保留测速信息，如 89.10Mbps、1Gbps。
 * - jsjd=1：保留解锁标签，如 Netflix、Disney+、ChatGPT、YouTube Premium，
 *   大小写自动统一。
 * - blpx=1：把带倍率/特殊标识的节点排到列表末尾（会打散地区分组）。
 *
 * 【过滤清理】
 * - clear=1：删除套餐、到期、剩余流量、官网、公告、订阅提示等非节点项目。
 * - pcgn=1：删除中国大陆节点；「沪港、深新、北京-日本、沪港专线」这类
 *   大陆入口 + 境外目的地的中转节点会保留，名称末尾追加「中转」。
 *   不加 pcgn 时大陆节点保留，地区显示为「中国」。
 * - nx=1：删除高倍率节点，只留 1 倍和无倍率的。
 * - blnx=1：只保留高倍率节点，1 倍和无倍率的删除。
 *
 * 【去重】
 * - jdqc=1：按 server + port + 协议 + 凭据（uuid/密码）去重，
 *   同入口不同账号的节点不会误删。
 * - jdqcyg=1：同 server 只保留一个，按协议优先级选
 *   （Snell > Hysteria2/TUIC > AnyTLS > Trojan > VMess > SS > VLESS > 其他）。
 * - jjdqc=1：只去重（配合 jdqc 或 jdqcyg），不改名、不做其他处理。
 *
 * 【其他】
 * - blockquic=on|off：给节点写入 block-quic 字段；不填则删除该字段。
 * =============================================================================
 */

const inArg = $arguments || {};
const parseBool = (value) => value === true || value === 1 || value === "1" || value === "true";

const nx = parseBool(inArg.nx);
const bl = parseBool(inArg.bl);
const blbz = parseBool(inArg.blbz);
const blcs = parseBool(inArg.blcs);
const blgd = parseBool(inArg.blgd);
const blpx = parseBool(inArg.blpx);
const blnx = parseBool(inArg.blnx);
const numone = parseBool(inArg.one);
const clear = parseBool(inArg.clear);
const addflag = parseBool(inArg.flag);
const nm = parseBool(inArg.nm);
const geo = parseBool(inArg.geo);
const srv = inArg.srv === undefined ? true : parseBool(inArg.srv);

let mmdb = null;
const pcgn = parseBool(inArg.pcgn);
const jdqc = parseBool(inArg.jdqc);
const jdqcyg = parseBool(inArg.jdqcyg);
const jjdqc = parseBool(inArg.jjdqc);
const jsjd = parseBool(inArg.jsjd);
const nf = parseBool(inArg.nf);

// IP 协议版本标注（基于 Sub-Store 原生「域名解析」操作写入的 _IPv4 / _IPv6 字段）
const xy = parseBool(inArg.xy);
const xysv = parseBool(inArg.xysv);

const FGF = inArg.fgf === undefined ? " " : (String(inArg.fgf) === "0" ? "" : String(inArg.fgf));
const SN = inArg.sn === undefined ? FGF : (String(inArg.sn) === "0" ? "" : String(inArg.sn));
const FNAME = inArg.name === undefined ? "" : String(inArg.name);
const BLKEY = inArg.blkey === undefined ? "" : String(inArg.blkey);
const blockquic = inArg.blockquic === undefined ? "" : String(inArg.blockquic).toLowerCase();

const nameMap = {
  cn: "cn", zh: "cn",
  us: "us", en: "us",
  quan: "quan",
  gq: "gq", flag: "gq"
};

const inname = nameMap[String(inArg.in || "").toLowerCase()] || "";
const outputName = nameMap[String(inArg.out || "").toLowerCase()] || "";

// ==========================================================================
// 地区映射数据
// ==========================================================================

const FG = "🇭🇰|🇲🇴|🇹🇼|🇯🇵|🇰🇷|🇸🇬|🇺🇸|🇬🇧|🇫🇷|🇩🇪|🇦🇺|🇦🇪|🇦🇫|🇦🇱|🇩🇿|🇦🇴|🇦🇷|🇦🇲|🇦🇹|🇦🇿|🇧🇭|🇧🇩|🇧🇾|🇧🇪|🇧🇿|🇧🇯|🇧🇹|🇧🇴|🇧🇦|🇧🇼|🇧🇷|🇻🇬|🇧🇳|🇧🇬|🇧🇫|🇧🇮|🇰🇭|🇨🇲|🇨🇦|🇨🇻|🇰🇾|🇨🇫|🇹🇩|🇨🇱|🇨🇴|🇰🇲|🇨🇬|🇨🇩|🇨🇷|🇭🇷|🇨🇾|🇨🇿|🇩🇰|🇩🇯|🇩🇴|🇪🇨|🇪🇬|🇸🇻|🇬🇶|🇪🇷|🇪🇪|🇪🇹|🇫🇯|🇫🇮|🇬🇦|🇬🇲|🇬🇪|🇬🇭|🇬🇷|🇬🇱|🇬🇹|🇬🇳|🇬🇾|🇭🇹|🇭🇳|🇭🇺|🇮🇸|🇮🇳|🇮🇩|🇮🇷|🇮🇶|🇮🇪|🇮🇲|🇮🇱|🇮🇹|🇨🇮|🇯🇲|🇯🇴|🇰🇿|🇰🇪|🇰🇼|🇰🇬|🇱🇦|🇱🇻|🇱🇧|🇱🇸|🇱🇷|🇱🇾|🇱🇹|🇱🇺|🇲🇰|🇲🇬|🇲🇼|🇲🇾|🇲🇻|🇲🇱|🇲🇹|🇲🇷|🇲🇺|🇲🇽|🇲🇩|🇲🇨|🇲🇳|🇲🇪|🇲🇦|🇲🇿|🇲🇲|🇳🇦|🇳🇵|🇳🇱|🇳🇿|🇳🇮|🇳🇪|🇳🇬|🇰🇵|🇳🇴|🇴🇲|🇵🇰|🇵🇦|🇵🇾|🇵🇪|🇵🇭|🇵🇹|🇵🇷|🇶🇦|🇷🇴|🇷🇺|🇷🇼|🇸🇲|🇸🇦|🇸🇳|🇷🇸|🇸🇱|🇸🇰|🇸🇮|🇸🇴|🇿🇦|🇪🇸|🇱🇰|🇸🇩|🇸🇷|🇸🇿|🇸🇪|🇨🇭|🇸🇾|🇹🇯|🇹🇿|🇹🇭|🇹🇬|🇹🇴|🇹🇹|🇹🇳|🇹🇷|🇹🇲|🇻🇮|🇺🇬|🇺🇦|🇺🇾|🇺🇿|🇻🇪|🇻🇳|🇾🇪|🇿🇲|🇿🇼|🇦🇩|🇷🇪|🇵🇱|🇬🇺|🇻🇦|🇱🇮|🇨🇼|🇸🇨|🇦🇶|🇬🇮|🇨🇺|🇫🇴|🇦🇽|🇧🇲|🇹🇱|🇨🇳|🇪🇺".split("|");

const EN = "HK|MO|TW|JP|KR|SG|US|GB|FR|DE|AU|AE|AF|AL|DZ|AO|AR|AM|AT|AZ|BH|BD|BY|BE|BZ|BJ|BT|BO|BA|BW|BR|VG|BN|BG|BF|BI|KH|CM|CA|CV|KY|CF|TD|CL|CO|KM|CG|CD|CR|HR|CY|CZ|DK|DJ|DO|EC|EG|SV|GQ|ER|EE|ET|FJ|FI|GA|GM|GE|GH|GR|GL|GT|GN|GY|HT|HN|HU|IS|IN|ID|IR|IQ|IE|IM|IL|IT|CI|JM|JO|KZ|KE|KW|KG|LA|LV|LB|LS|LR|LY|LT|LU|MK|MG|MW|MY|MV|ML|MT|MR|MU|MX|MD|MC|MN|ME|MA|MZ|MM|NA|NP|NL|NZ|NI|NE|NG|KP|NO|OM|PK|PA|PY|PE|PH|PT|PR|QA|RO|RU|RW|SM|SA|SN|RS|SL|SK|SI|SO|ZA|ES|LK|SD|SR|SZ|SE|CH|SY|TJ|TZ|TH|TG|TO|TT|TN|TR|TM|VI|UG|UA|UY|UZ|VE|VN|YE|ZM|ZW|AD|RE|PL|GU|VA|LI|CW|SC|AQ|GI|CU|FO|AX|BM|TL|CN|EU".split("|");

const ZH = "香港|澳门|台湾|日本|韩国|新加坡|美国|英国|法国|德国|澳大利亚|阿联酋|阿富汗|阿尔巴尼亚|阿尔及利亚|安哥拉|阿根廷|亚美尼亚|奥地利|阿塞拜疆|巴林|孟加拉国|白俄罗斯|比利时|伯利兹|贝宁|不丹|玻利维亚|波斯尼亚和黑塞哥维那|博茨瓦纳|巴西|英属维京群岛|文莱|保加利亚|布基纳法索|布隆迪|柬埔寨|喀麦隆|加拿大|佛得角|开曼群岛|中非共和国|乍得|智利|哥伦比亚|科摩罗|刚果(布)|刚果(金)|哥斯达黎加|克罗地亚|塞浦路斯|捷克|丹麦|吉布提|多米尼加共和国|厄瓜多尔|埃及|萨尔瓦多|赤道几内亚|厄立特里亚|爱沙尼亚|埃塞俄比亚|斐济|芬兰|加蓬|冈比亚|格鲁吉亚|加纳|希腊|格陵兰|危地马拉|几内亚|圭亚那|海地|洪都拉斯|匈牙利|冰岛|印度|印尼|伊朗|伊拉克|爱尔兰|马恩岛|以色列|意大利|科特迪瓦|牙买加|约旦|哈萨克斯坦|肯尼亚|科威特|吉尔吉斯斯坦|老挝|拉脱维亚|黎巴嫩|莱索托|利比里亚|利比亚|立陶宛|卢森堡|马其顿|马达加斯加|马拉维|马来|马尔代夫|马里|马耳他|毛利塔尼亚|毛里求斯|墨西哥|摩尔多瓦|摩纳哥|蒙古|黑山共和国|摩洛哥|莫桑比克|缅甸|纳米比亚|尼泊尔|荷兰|新西兰|尼加拉瓜|尼日尔|尼日利亚|朝鲜|挪威|阿曼|巴基斯坦|巴拿马|巴拉圭|秘鲁|菲律宾|葡萄牙|波多黎各|卡塔尔|罗马尼亚|俄罗斯|卢旺达|圣马力诺|沙特阿拉伯|塞内加尔|塞尔维亚|塞拉利昂|斯洛伐克|斯洛文尼亚|索马里|南非|西班牙|斯里兰卡|苏丹|苏里南|斯威士兰|瑞典|瑞士|叙利亚|塔吉克斯坦|坦桑尼亚|泰国|多哥|汤加|特立尼达和多巴哥|突尼斯|土耳其|土库曼斯坦|美属维尔京群岛|乌干达|乌克兰|乌拉圭|乌兹别克斯坦|委内瑞拉|越南|也门|赞比亚|津巴布韦|安道尔|留尼汪|波兰|关岛|梵蒂冈|列支敦士登|库拉索|塞舌尔|南极|直布罗陀|古巴|法罗群岛|奥兰群岛|百慕达|东帝汶|中国|欧盟".split("|");

const QC = "Hong Kong|Macao|Taiwan|Japan|Korea|Singapore|United States|United Kingdom|France|Germany|Australia|United Arab Emirates|Afghanistan|Albania|Algeria|Angola|Argentina|Armenia|Austria|Azerbaijan|Bahrain|Bangladesh|Belarus|Belgium|Belize|Benin|Bhutan|Bolivia|Bosnia and Herzegovina|Botswana|Brazil|British Virgin Islands|Brunei|Bulgaria|Burkina-faso|Burundi|Cambodia|Cameroon|Canada|CapeVerde|CaymanIslands|Central African Republic|Chad|Chile|Colombia|Comoros|Congo-Brazzaville|Congo-Kinshasa|CostaRica|Croatia|Cyprus|Czech Republic|Denmark|Djibouti|Dominican Republic|Ecuador|Egypt|EISalvador|Equatorial Guinea|Eritrea|Estonia|Ethiopia|Fiji|Finland|Gabon|Gambia|Georgia|Ghana|Greece|Greenland|Guatemala|Guinea|Guyana|Haiti|Honduras|Hungary|Iceland|India|Indonesia|Iran|Iraq|Ireland|Isle of Man|Israel|Italy|Ivory Coast|Jamaica|Jordan|Kazakstan|Kenya|Kuwait|Kyrgyzstan|Laos|Latvia|Lebanon|Lesotho|Liberia|Libya|Lithuania|Luxembourg|Macedonia|Madagascar|Malawi|Malaysia|Maldives|Mali|Malta|Mauritania|Mauritius|Mexico|Moldova|Monaco|Mongolia|Montenegro|Morocco|Mozambique|Myanmar(Burma)|Namibia|Nepal|Netherlands|New Zealand|Nicaragua|Niger|Nigeria|NorthKorea|Norway|Oman|Pakistan|Panama|Paraguay|Peru|Philippines|Portugal|PuertoRico|Qatar|Romania|Russia|Rwanda|SanMarino|SaudiArabia|Senegal|Serbia|SierraLeone|Slovakia|Slovenia|Somalia|SouthAfrica|Spain|SriLanka|Sudan|Suriname|Swaziland|Sweden|Switzerland|Syria|Tajikstan|Tanzania|Thailand|Togo|Tonga|TrinidadandTobago|Tunisia|Turkey|Turkmenistan|U.S.Virgin Islands|Uganda|Ukraine|Uruguay|Uzbekistan|Venezuela|Vietnam|Yemen|Zambia|Zimbabwe|Andorra|Reunion|Poland|Guam|Vatican|Liechtensteins|Curacao|Seychelles|Antarctica|Gibraltar|Cuba|Faroe Islands|Ahvenanmaa|Bermuda|Timor-Leste|China|Europe".split("|");

// ==========================================================================
// 过滤与提取规则
// ==========================================================================

const specialRegex = [
  /(\d\.)?\d+×/,
  /IPLC|IEPL|Kern|Edge|Pro|Std|Exp|Biz|Fam|Game|Buy|Zx|LB|Game/
];

const nameclear = /套餐|到期|有效期|剩余(?:流量|时间)?|版本|已用|过期|失联|测试|官方|官网|网址|备用|客服|网站|获取|订阅(?:地址|链接)?|流量(?:包|已用|剩余|重置)?|机场|下次|官址|联系|邮箱|工单|学术|回国|更新通知|公告|频道|订阅入口|官网入口|入口地址|教程|使用说明|购买|续费|充值|邀请(?:码)?|返利|余额|过期时间|总流量|使用流量|每月重置|维护(?:中)?|失效|不可用|防失联|QQ群|微信群|Telegram(?:群)?|(?:\bTG\b|TG群)|\b(?:USE(?:D)?|TOTAL|EXPIRE|EMAIL|TEST|TRAFFIC|RESET|SUBSCRIBE|OFFICIAL|NOTICE|CHANNEL|GROUP|RENEW|BUY|PAY|INVITE|BALANCE|HOME|WEB|URL)\b|HTTPS?:\/\/|[-—_ ]*以下为.+?区[-—_ ]*/i;
const regexArray = [
  /ˣ²/, /ˣ³/, /ˣ⁴/, /ˣ⁵/, /ˣ⁶/, /ˣ⁷/, /ˣ⁸/, /ˣ⁹/, /ˣ¹⁰/,
  /ˣ²⁰/, /ˣ³⁰/, /ˣ⁴⁰/, /ˣ⁵⁰/,
  /IPLC/i, /IEPL/i, /核心/, /边缘/, /高级/, /标准/, /实验/, /商宽/, /家宽/,
  /游戏|game/i, /购物/, /专线/, /LB/, /cloudflare/i, /\budp\b/i, /\bgpt\b/i, /udpn\b/
];

const valueArray = [
  "2×", "3×", "4×", "5×", "6×", "7×", "8×", "9×", "10×",
  "20×", "30×", "40×", "50×",
  "IPLC", "IEPL", "Kern", "Edge", "Pro", "Std", "Exp", "Biz", "Fam", "Game",
  "Buy", "Zx", "LB", "CF", "UDP", "GPT", "UDPN"
];

const superscriptDigits = "¹²³⁴⁵⁶⁷⁸⁹⁰";
const superscriptRateRegex = `(?:[${superscriptDigits}]+ˣ|ˣ[${superscriptDigits}]+)`;
const nameblnx = new RegExp(`(高倍|(?!1)\\d+[x×倍]|${superscriptRateRegex})`, "i");
const namenx = new RegExp(`(高倍|(?!1)(0\\.\\d+|\\d+)[x×倍]|${superscriptRateRegex})`, "i");


const unlockRegex = /\b(?:Netflix|HBO|Prime\s*Video|YouTube\s*Premium|YouTube|OpenAI|ChatGPT|GPT(?!\w)|Claude|Gemini|Copilot|Bard|DeepSeek|Kimi)\b|\bDisney\+?|奈飞|智谱|讯飞|通义|千问|流媒体|解锁/i;

// ==========================================================================
// 地区别名
// ==========================================================================

const regionRules = [
  ["美国", /美国|美西|美东|洛杉矶|圣何塞|硅谷|俄勒冈|西雅图|达拉斯|亚特兰大|迈阿密|纽约|芝加哥|凤凰城|丹佛|拉斯维加斯|休斯顿|华盛顿|旧金山|波士顿|费城|\bUSA\b|\bUS\b|America|United States|美利坚|波特兰|哥伦布|Los Angeles|San Jose|Silicon Valley|Michigan|Boston|(深|沪|呼|京|广|杭)美/gi],
  ["加拿大", /加拿大|温哥华|多伦多|蒙特利尔|卡尔加里|渥太华|\bCA\b|Canada/gi],
  ["墨西哥", /墨西哥|墨西哥城|\bMX\b|Mexico/gi],
  ["巴西", /巴西|圣保罗|里约热内卢|巴西利亚|\bBR\b|Brazil|\bBRA\b/gi],
  ["阿根廷", /阿根廷|布宜诺斯艾利斯|\bAR\b|Argentina/gi],
  ["智利", /智利|圣地亚哥|\bCL\b|Chile/gi],
  ["哥伦比亚", /哥伦比亚|波哥大|\bCO\b|Colombia/gi],
  ["秘鲁", /秘鲁|利马|\bPE\b|Peru/gi],
  ["委内瑞拉", /委内瑞拉|加拉加斯|\bVE\b|Venezuela/gi],

  ["英国", /英国|伦敦|曼彻斯特|伯明翰|爱丁堡|\bUK\b|\bGB\b|United Kingdom|Britain|Great Britain|大不列颠|英伦|\bGBR\b|Edinburgh/gi],
  ["德国", /德国|法兰克福|柏林|慕尼黑|杜塞尔多夫|汉堡|斯图加特|\bDE\b|Germany|德意志|\bDEU\b|Frankfurt|Hamburg|(深|沪|呼|京|广|杭)德(?!.*(I|线))|滬德/gi],
  ["法国", /法国|巴黎|马赛|里昂|\bFR\b|France|法兰西|\bFRA\b/gi],
  ["荷兰", /荷兰|阿姆斯特丹|鹿特丹|\bNL\b|Netherlands/gi],
  ["瑞典", /瑞典|斯德哥尔摩|哥德堡|\bSE\b|Sweden/gi],
  ["挪威", /挪威|奥斯陆|卑尔根|\bNO\b|Norway/gi],
  ["芬兰", /芬兰|赫尔辛基|\bFI\b|Finland/gi],
  ["丹麦", /丹麦|哥本哈根|\bDK\b|Denmark/gi],
  ["波兰", /波兰|华沙|克拉科夫|\bPL\b|Poland/gi],
  ["意大利", /意大利|米兰|罗马|都灵|\bIT\b|Italy/gi],
  ["西班牙", /西班牙|马德里|巴塞罗那|\bES\b|Spain/gi],
  ["葡萄牙", /葡萄牙|里斯本|波尔图|\bPT\b|Portugal/gi],
  ["比利时", /比利时|布鲁塞尔|\bBE\b|Belgium/gi],
  ["瑞士", /瑞士|苏黎世|日内瓦|\bCH\b|Switzerland|Zurich/gi],
  ["奥地利", /奥地利|维也纳|\bAT\b|Austria/gi],
  ["爱尔兰", /爱尔兰|都柏林|\bIE\b|Ireland/gi],
  ["捷克", /捷克|布拉格|\bCZ\b|Czech|捷克共和国/gi],
  ["匈牙利", /匈牙利|布达佩斯|\bHU\b|Hungary/gi],
  ["罗马尼亚", /罗马尼亚|布加勒斯特|\bRO\b|Romania/gi],
  ["乌克兰", /乌克兰|基辅|\bUA\b|Ukraine/gi],
  ["俄罗斯", /俄罗斯|莫斯科|圣彼得堡|新西伯利亚|叶卡捷琳堡|喀山|\bRU\b|Russia|Moscow|Novosibirsk|Kazan/gi],
  ["土耳其", /土耳其|伊斯坦布尔|安卡拉|\bTR\b|Turkey|\bTUR\b/gi],
  ["希腊", /希腊|雅典|\bGR\b|Greece/gi],
  ["白俄罗斯", /白俄罗斯|明斯克|\bBY\b|Belarus/gi],
  ["保加利亚", /保加利亚|索非亚|\bBG\b|Bulgaria/gi],
  ["爱沙尼亚", /爱沙尼亚|塔林|\bEE\b|Estonia/gi],
  ["拉脱维亚", /拉脱维亚|里加|\bLV\b|Latvia/gi],
  ["立陶宛", /立陶宛|维尔纽斯|\bLT\b|Lithuania/gi],
  ["卢森堡", /卢森堡|卢森堡市|\bLU\b|Luxembourg/gi],
  ["马耳他", /马耳他|瓦莱塔|\bMT\b|Malta/gi],
  ["塞浦路斯", /塞浦路斯|尼科西亚|\bCY\b|Cyprus/gi],
  ["斯洛伐克", /斯洛伐克|布拉迪斯拉发|\bSK\b|Slovakia/gi],
  ["斯洛文尼亚", /斯洛文尼亚|卢布尔雅那|\bSI\b|Slovenia/gi],
  ["克罗地亚", /克罗地亚|萨格勒布|\bHR\b|Croatia/gi],
  ["塞尔维亚", /塞尔维亚|贝尔格莱德|\bRS\b|Serbia/gi],
  ["黑山共和国", /黑山共和国|黑山|波德戈里察|\bME\b|Montenegro/gi],
  ["马其顿", /北马其顿|马其顿|斯科普里|\bMK\b|Macedonia/gi],
  ["阿尔巴尼亚", /阿尔巴尼亚|地拉那|\bAL\b|Albania/gi],
  ["格鲁吉亚", /格鲁吉亚|第比利斯|\bGE\b|Georgia/gi],
  ["亚美尼亚", /亚美尼亚|埃里温|\bAM\b|Armenia/gi],
  ["阿塞拜疆", /阿塞拜疆|巴库|\bAZ\b|Azerbaijan/gi],
  ["摩尔多瓦", /摩尔多瓦|基希讷乌|\bMD\b|Moldova/gi],

  ["香港", /香港|Hongkong|Hong\s*Kong|\bHK\b|\bHKG\b|(深|沪|呼|京|广|杭)港(?!.*(I|线))/gi],
  ["澳门", /澳门|Macao|Macau|\bMO\b/gi],
  ["台湾", /台湾|台北|新北|台中|高雄|台南|Taipei|Taiwan|\bTW\b|\bTWN\b|新台|(?<![平电讲站线专])台(?![式湾北中南东港澳])/gi],
  ["中国", /中国大陆|中国|大陆|内地|北京|上海|广州|深圳|杭州|成都|重庆|天津|武汉|南京|西安|苏州|长沙|郑州|青岛|大连|宁波|厦门|福州|昆明|合肥|济南|哈尔滨|沈阳|长春|石家庄|太原|南昌|贵阳|南宁|兰州|海口|乌鲁木齐|呼和浩特|银川|西宁|拉萨|\bCHN\b|China/gi],
  ["日本", /日本|东京|大阪|名古屋|福冈|札幌|\bJP\b|Japan|东瀛|\bJPN\b|Tokyo|Osaka|(深|沪|呼|京|广|杭|中|辽)日(?!.*(I|线))|大坂/gi],
  ["朝鲜", /朝鲜|平壤|North\s?Korea|\bKP\b|\bPRK\b/gi],
  ["韩国", /韩国|首尔|春川|釜山|仁川|大邱|\bKR\b|Korea|南韩|\bKOR\b|Seoul|Chuncheon|Busan|Incheon|韩/gi],
  ["新加坡", /新加坡|狮城|\bSG\b|Singapore|\bSGP\b|(深|沪|呼|京|广|杭)新/gi],
  ["马来", /马来西亚|马来|吉隆坡|\bMY\b|Malaysia|\bMYS\b/gi],
  ["菲律宾", /菲律宾|马尼拉|宿务|\bPH\b|Philippines|\bPHL\b|Manila|Cebu/gi],
  ["泰国", /泰国|泰國|曼谷|清迈|普吉|芭提雅|\bTH\b|Thailand|\bTHA\b|Bangkok|Chiangmai|Phuket/gi],
  ["越南", /越南|河内|胡志明|岘港|西贡|\bVN\b|Vietnam|\bVNM\b|Hanoi|Saigon/gi],
  ["印尼", /印尼|印度尼西亚|雅加达|泗水|巴厘|\bID\b|Indonesia|\bIDN\b|Jakarta|Surabaya|Bali/gi],
  ["印度", /印度|孟买|新德里|班加罗尔|海得拉巴|钦奈|\bIN\b|India|Mumbai|Hyderabad|Chennai/gi],
  ["巴基斯坦", /巴基斯坦|卡拉奇|拉合尔|\bPK\b|Pakistan/gi],
  ["孟加拉国", /孟加拉国|孟加拉|达卡|\bBD\b|Bangladesh/gi],
  ["斯里兰卡", /斯里兰卡|科伦坡|\bLK\b|Sri Lanka/gi],
  ["尼泊尔", /尼泊尔|加德满都|\bNP\b|Nepal/gi],
  ["缅甸", /缅甸|仰光|内比都|\bMM\b|Myanmar/gi],
  ["老挝", /老挝|万象|\bLA\b|Laos/gi],
  ["柬埔寨", /柬埔寨|金边|\bKH\b|Cambodia/gi],
  ["阿联酋", /阿联酋|迪拜|阿布扎比|\bAE\b|UAE|阿拉伯联合酋长国|\bARE\b|Dubai|United Arab Emirates/gi],
  ["沙特阿拉伯", /沙特阿拉伯|利雅得|吉达|\bSA\b|Saudi/gi],
  ["以色列", /以色列|特拉维夫|耶路撒冷|\bIL\b|Israel/gi],
  ["伊朗", /伊朗|德黑兰|\bIR\b|Iran/gi],
  ["伊拉克", /伊拉克|巴格达|\bIQ\b|Iraq/gi],
  ["科威特", /科威特|科威特城|\bKW\b|Kuwait/gi],
  ["卡塔尔", /卡塔尔|多哈|\bQA\b|Qatar|Doha/gi],
  ["阿曼", /阿曼|马斯喀特|\bOM\b|Oman|Muscat/gi],
  ["巴林", /巴林|麦纳麦|\bBH\b|Bahrain|Manama/gi],
  ["哈萨克斯坦", /哈萨克斯坦|阿斯塔纳|阿拉木图|\bKZ\b|Kazakhstan|Kazakstan/gi],
  ["乌兹别克斯坦", /乌兹别克斯坦|塔什干|\bUZ\b|Uzbekistan/gi],
  ["土库曼斯坦", /土库曼斯坦|阿什哈巴德|\bTM\b|Turkmenistan/gi],
  ["吉尔吉斯斯坦", /吉尔吉斯斯坦|比什凯克|\bKG\b|Kyrgyzstan/gi],
  ["塔吉克斯坦", /塔吉克斯坦|杜尚别|\bTJ\b|Tajikistan/gi],

  ["澳大利亚", /澳大利亚|澳洲|悉尼|墨尔本|布里斯班|珀斯|阿德莱德|土澳|\bAU\b|Australia|(深|沪|呼|京|广|杭)澳/gi],
  ["新西兰", /新西兰|奥克兰|惠灵顿|\bNZ\b|New Zealand/gi],
  ["南非", /南非|约翰内斯堡|开普敦|比勒陀利亚|\bZA\b|South Africa/gi],
  ["埃及", /埃及|开罗|亚历山大|\bEG\b|Egypt|Cairo/gi],
  ["尼日利亚", /尼日利亚|拉各斯|阿布贾|\bNG\b|Nigeria/gi],
  ["肯尼亚", /肯尼亚|内罗毕|蒙巴萨|\bKE\b|Kenya/gi],
  ["摩洛哥", /摩洛哥|卡萨布兰卡|拉巴特|\bMA\b|Morocco/gi],
  ["索马里", /索马里|Somalia/gi],
  ["马里", /马里|Mali/gi],
  ["冰岛", /冰岛|雷克雅未克|\bIS\b|Iceland|Reykjavik/gi]
];

// ==========================================================================
// 大陆节点与中转节点识别
// ==========================================================================

const MAINLAND_ROUTE_PREFIX =
  "(?:北京|上海|广州|深圳|杭州|成都|重庆|天津|武汉|南京|厦门|福州|郑州|西安|宁波|青岛|大连|昆明|长沙|济南|合肥|南昌|" +
  "Beijing|Peking|Shanghai|Guangzhou|Canton|Shenzhen|Hangzhou|Chengdu|Chongqing|Tianjin|Wuhan|Nanjing|Xiamen|Fuzhou|Zhengzhou|Xi(?:[' -]?)an|Xian|Ningbo|Qingdao|Dalian|Kunming|Changsha|Jinan|Hefei|Nanchang|" +
  "京|沪|广|深|杭|蓉|渝|津|汉|宁|厦|福|郑|西|冀|晋|辽|吉|黑|苏|浙|皖|闽|赣|鲁|豫|鄂|湘|粤|琼|川|蜀|黔|滇|陕|秦|甘|陇|青|蒙|桂|藏)";

const TRANSIT_DESTINATIONS = [
  ["香港", "(?:香港|Hong\\s*Kong|Hongkong|HKG|HK|港(?![一-龥])|港(?=专线|线路|线|入口|中转|直连))"],
  ["澳门", "(?:澳门|Macao|Macau|MAC|MO)"],
  ["台湾", "(?:台湾|Taiwan|Taipei|TWN|TW|台(?![一-龥])|台(?=专线|线路|线|入口|中转|直连))"],
  ["日本", "(?:日本|Japan|Tokyo|Osaka|JPN|JP|日(?![一-龥])|日(?=专线|线路|线|入口|中转|直连))"],
  ["韩国", "(?:韩国|Korea|Seoul|KOR|KR|韩(?![一-龥])|韩(?=专线|线路|线|入口|中转|直连))"],
  ["新加坡", "(?:新加坡|Singapore|SGP|SG|新(?![一-龥])|新(?=专线|线路|线|入口|中转|直连))"],
  ["美国", "(?:美国|United\\s*States|America|USA|US|美(?![一-龥])|美(?=专线|线路|线|入口|中转|直连))"],
  ["英国", "(?:英国|United\\s*Kingdom|Britain|UK|GB|英(?![一-龥])|英(?=专线|线路|线|入口|中转|直连))"],
  ["法国", "(?:法国|France|FR|法(?![一-龥])|法(?=专线|线路|线|入口|中转|直连))"],
  ["德国", "(?:德国|Germany|DE|德(?![一-龥])|德(?=专线|线路|线|入口|中转|直连))"],
  ["荷兰", "(?:荷兰|Netherlands|NL|荷(?![一-龥])|荷(?=专线|线路|线|入口|中转|直连))"],
  ["俄罗斯", "(?:俄罗斯|Russia|RU|俄(?![一-龥])|俄(?=专线|线路|线|入口|中转|直连))"],
  ["土耳其", "(?:土耳其|Turkey|TR|土(?![一-龥])|土(?=专线|线路|线|入口|中转|直连))"],
  ["加拿大", "(?:加拿大|Canada|CA|加(?![一-龥])|加(?=专线|线路|线|入口|中转|直连))"],
  ["澳大利亚", "(?:澳大利亚|Australia|AU|澳(?![一-龥])|澳(?=专线|线路|线|入口|中转|直连))"],
  ["新西兰", "(?:新西兰|New\\s*Zealand|NZ)"]
];

const TRANSIT_ROUTE_REGEX = new RegExp(
  `${MAINLAND_ROUTE_PREFIX}[\\s_-]*(?:${TRANSIT_DESTINATIONS.map((item) => item[1]).join("|")})`,
  "i"
);

const TRANSIT_NORMALIZE_RULES = TRANSIT_DESTINATIONS.map((item) => {
  return [item[0], new RegExp(`${MAINLAND_ROUTE_PREFIX}[\\s_-]*${item[1]}`, "gi")];
});

const KEEP_HMT_REGEX = /香港|澳门|台湾|台北|新北|台中|高雄|台南|Hong\s*Kong|Hongkong|Macao|Macau|Taiwan|Taipei|\bHKG?\b|\bMO\b|\bTWN?\b|🇭🇰|🇲🇴|🇹🇼/i;

const MAINLAND_FULL_REGEX =
  /中国大陆|中国|大陆(?:节点|线路|入口)?|内地|国内|回国|\bCHN\b|\bChina\b|\bCN(?:\d|[-_\s]|$)|北京|上海|广州|深圳|杭州|成都|重庆|天津|武汉|南京|厦门|福州|郑州|西安|宁波|青岛|大连|昆明|长沙|济南|合肥|南昌|Beijing|Peking|Shanghai|Guangzhou|Canton|Shenzhen|Hangzhou|Chengdu|Chongqing|Tianjin|Wuhan|Nanjing|Xiamen|Fuzhou|Zhengzhou|Xi(?:['\s-]?)an|Xian|Ningbo|Qingdao|Dalian|Kunming|Changsha|Jinan|Hefei|Nanchang|Hebei|山西|辽宁|吉林|黑龙江|江苏|浙江|安徽|福建|江西|山东|河南|湖北|湖南|广东|海南|四川|贵州|云南|陕西|甘肃|青海|内蒙古|新疆|西藏|宁夏|广西|电信|联通|移动|广电|鹏博士|教育网|国内BGP|BGP国内|BGP中转/i;

const MAINLAND_SHORT_CODE_REGEX =
  /(?:京|沪|广|深|杭|蓉|渝|津|汉|宁|厦|福|郑|西|冀|晋|辽|吉|黑|苏|浙|皖|闽|赣|鲁|豫|鄂|湘|粤|琼|川|蜀|黔|滇|陕|秦|甘|陇|青|蒙|桂|藏)(?=\d|[-_\s]|BGP|CN|电信|联通|移动|广电|$)/i;

// ==========================================================================
// 辅助函数
// ==========================================================================

function getList(arg) {
  if (arg === "us") return EN;
  if (arg === "gq") return FG;
  if (arg === "quan") return QC;
  return ZH;
}

function getPriority(type) {
  const protocol = String(type || "").toLowerCase();

  if (!protocol) return 10;
  if (protocol.includes("snell")) return 1;
  if (protocol.includes("hy2") || protocol.includes("hysteria2") || protocol.includes("tuic")) return 2;
  if (protocol.includes("anytls")) return 3;
  if (protocol.includes("trojan")) return 4;
  if (protocol.includes("vmess")) return 5;
  if (protocol.includes("ssr")) return 9;
  if (protocol.includes("ss") && !protocol.includes("vless")) return 6;
  if (protocol.includes("vless")) return 7;
  if (protocol.includes("wireguard") || protocol.includes("hysteria") || protocol.includes("quic") || protocol.includes("udp")) return 8;

  return 9;
}

function dedupeByServer(proxies) {
  const bestByServer = new Map();
  const noServer = [];

  proxies.forEach((node) => {
    const server = node.server || "";

    if (!server) {
      noServer.push(node);
      return;
    }

    const current = bestByServer.get(server);

    if (!current || getPriority(node.type) < getPriority(current.type)) {
      bestByServer.set(server, node);
    }
  });

  return Array.from(bestByServer.values()).concat(noServer);
}

function dedupeByEndpoint(proxies) {
  const seen = new Set();

  return proxies.filter((node) => {
    if (!node.server) return true;

    const credential = node.uuid || node.password || node.username || "";
    const identity = `${node.server || ""}:${node.port || ""}:${node.type || ""}:${credential}`;

    if (seen.has(identity)) return false;
    seen.add(identity);
    return true;
  });
}

function isAsciiLetter(character) {
  if (!character) return false;

  const code = character.charCodeAt(0);
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

// 这些两字母码本身是常见英文单词/缩写，只有贴着数字或分隔符才算地区
const AMBIGUOUS_CC = new Set([
  "IT", "ME", "NO", "IS", "AM", "BY", "SO", "TO", "ID", "IN",
  "AT", "BE", "MY", "DO", "TG", "PE", "LA", "MA", "PA", "HR", "IE", "RE"
]);

function looksLikeRegionTag(source, index, length) {
  const before = source.charAt(index - 1);
  const after = source.charAt(index + length);
  const separators = "-_/|·.";

  if (/\d/.test(before) || /\d/.test(after)) return true;
  // IT-01 / NO_02 / US 3 这种“码 + 分隔符 + 数字”才算地区
  if (/^[-_.\s]?\d{1,3}(?![A-Z0-9])/.test(source.slice(index + length))) return true;

  return false;
}

function containsCountryCode(name, code) {
  const text = String(name || "");
  const source = text.toUpperCase();
  const target = String(code || "").toUpperCase();
  let index = source.indexOf(target);

  while (index !== -1) {
    const before = source.charAt(index - 1);
    const after = source.charAt(index + target.length);

    if (!isAsciiLetter(before) && !isAsciiLetter(after)) {
      if (!AMBIGUOUS_CC.has(target)) return true;
      if (looksLikeRegionTag(source, index, target.length)) return true;
    }

    index = source.indexOf(target, index + 1);
  }

  return false;
}

function buildRegionMap(outList) {
  const map = {};
  const inputLists = inname ? [getList(inname)] : [ZH, FG, QC, EN];

  inputLists.forEach((inputList) => {
    inputList.forEach((value, index) => {
      if (value) map[value] = outList[index];
    });
  });

  return map;
}

function findMappedRegion(name, regionMap, inputLists) {
  const text = String(name || "");

  for (let listIndex = 0; listIndex < inputLists.length; listIndex += 1) {
    const list = inputLists[listIndex];
    let best = null;

    for (let index = 0; index < list.length; index += 1) {
      const source = list[index];
      if (!source) continue;

      const matched = list === EN
        ? containsCountryCode(text, source)
        : text.includes(source);

      // 同表内取最长匹配，防索马里含马里、NorthKorea 含 Korea 这类子串误判
      if (matched && (!best || source.length > best.length)) best = source;
    }

    if (best) return regionMap[best];
  }

  return null;
}

// ==========================================================================
// 服务端地址推断（节点名没带地区时兜底）
// ==========================================================================

const EN_SET = new Set(EN);

const CC_ALIAS = { UK: "GB", EL: "GR" };

// 只收多字母、歧义小的城市 / 国名词，避免把普通单词误判成国家
const SERVER_CITY_WORDS = [
  ["hongkong", "HK"], ["hong-kong", "HK"], ["kowloon", "HK"],
  ["singapore", "SG"], ["tokyo", "JP"], ["osaka", "JP"], ["hokkaido", "JP"],
  ["seoul", "KR"], ["chuncheon", "KR"], ["taipei", "TW"], ["taiwan", "TW"],
  ["macau", "MO"], ["macao", "MO"],
  ["frankfurt", "DE"], ["germany", "DE"], ["berlin", "DE"], ["munich", "DE"],
  ["amsterdam", "NL"], ["netherlands", "NL"], ["rotterdam", "NL"],
  ["moscow", "RU"], ["russia", "RU"], ["petersburg", "RU"],
  ["london", "GB"], ["britain", "GB"], ["england", "GB"],
  ["paris", "FR"], ["france", "FR"], ["marseille", "FR"],
  ["warsaw", "PL"], ["poland", "PL"], ["istanbul", "TR"], ["turkey", "TR"],
  ["tehran", "IR"], ["iran", "IR"], ["dubai", "AE"], ["emirates", "AE"],
  ["mumbai", "IN"], ["india", "IN"], ["delhi", "IN"],
  ["sydney", "AU"], ["melbourne", "AU"], ["australia", "AU"],
  ["toronto", "CA"], ["montreal", "CA"], ["canada", "CA"],
  ["miami", "US"], ["dallas", "US"], ["seattle", "US"], ["chicago", "US"],
  ["losangeles", "US"], ["newyork", "US"], ["siliconvalley", "US"], ["usa", "US"],
  ["helsinki", "FI"], ["finland", "FI"], ["stockholm", "SE"], ["sweden", "SE"],
  ["zurich", "CH"], ["switzerland", "CH"], ["vienna", "AT"], ["austria", "AT"],
  ["madrid", "ES"], ["spain", "ES"], ["milan", "IT"], ["italy", "IT"],
  ["lisbon", "PT"], ["portugal", "PT"], ["brussels", "BE"], ["belgium", "BE"],
  ["copenhagen", "DK"], ["denmark", "DK"], ["oslo", "NO"], ["norway", "NO"],
  ["prague", "CZ"], ["budapest", "HU"], ["bucharest", "RO"], ["romania", "RO"],
  ["kyiv", "UA"], ["kiev", "UA"], ["ukraine", "UA"], ["minsk", "BY"],
  ["riga", "LV"], ["tallinn", "EE"], ["vilnius", "LT"], ["belgrade", "RS"],
  ["zagreb", "HR"], ["sofia", "BG"], ["athens", "GR"], ["greece", "GR"],
  ["almaty", "KZ"], ["tashkent", "UZ"], ["baku", "AZ"], ["yerevan", "AM"],
  ["tbilisi", "GE"], ["chisinau", "MD"], ["saopaulo", "BR"], ["brazil", "BR"],
  ["bogota", "CO"], ["santiago", "CL"], ["buenosaires", "AR"], ["lima", "PE"],
  ["mexico", "MX"], ["johannesburg", "ZA"], ["capetown", "ZA"], ["cairo", "EG"],
  ["lagos", "NG"], ["nairobi", "KE"], ["casablanca", "MA"], ["telaviv", "IL"],
  ["riyadh", "SA"], ["doha", "QA"], ["kuwait", "KW"], ["manama", "BH"],
  ["muscat", "OM"], ["amman", "JO"], ["beirut", "LB"], ["baghdad", "IQ"],
  ["karachi", "PK"], ["dhaka", "BD"], ["colombo", "LK"], ["kathmandu", "NP"],
  ["bangkok", "TH"], ["hanoi", "VN"], ["hochiminh", "VN"], ["jakarta", "ID"],
  ["kualalumpur", "MY"], ["manila", "PH"], ["phnompenh", "KH"], ["vientiane", "LA"],
  ["yangon", "MM"], ["ulaanbaatar", "MN"], ["auckland", "NZ"], ["wellington", "NZ"],
  ["ashburn", "US"], ["sanjose", "US"], ["sanfrancisco", "US"], ["phoenix", "US"],
  ["denver", "US"], ["atlanta", "US"], ["houston", "US"], ["lasvegas", "US"],
  ["fremont", "US"], ["portland", "US"], ["columbus", "US"], ["kansas", "US"],
  ["buffalo", "US"], ["minneapolis", "US"], ["detroit", "US"], ["charlotte", "US"],
  ["nashville", "US"], ["austin", "US"], ["orlando", "US"], ["tampa", "US"],
  ["pittsburgh", "US"], ["cincinnati", "US"], ["cleveland", "US"], ["saltlake", "US"],
  ["nuremberg", "DE"], ["nurnberg", "DE"], ["falkenstein", "DE"],
  ["busan", "KR"], ["incheon", "KR"], ["nagoya", "JP"], ["fukuoka", "JP"],
  ["sapporo", "JP"], ["kaohsiung", "TW"], ["taichung", "TW"], ["danang", "VN"],
  ["phuket", "TH"], ["chiangmai", "TH"], ["cebu", "PH"], ["surabaya", "ID"],
  ["bali", "ID"], ["lahore", "PK"], ["islamabad", "PK"], ["bangalore", "IN"],
  ["bengaluru", "IN"], ["hyderabad", "IN"], ["pune", "IN"], ["kolkata", "IN"],
  ["ahmedabad", "IN"], ["chennai", "IN"], ["novosibirsk", "RU"],
  ["yekaterinburg", "RU"], ["vladivostok", "RU"], ["kazan", "RU"]
];

// 机场/服务商主机名常用的国家词干，整标签精确匹配（swed / ger / ned / fra …）
const STEM_CC = {
  ned: "NL",
  swed: "SE", sver: "SE", norw: "NO", dan: "DK", fin: "FI", ger: "DE",
  deut: "DE", neth: "NL", holl: "NL", belg: "BE", fran: "FR", ital: "IT",
  espa: "ES", port: "PT", pol: "PL", czech: "CZ", slov: "SK", hung: "HU",
  roma: "RO", bulg: "BG", gree: "GR", turk: "TR", ukr: "UA", russ: "RU",
  bela: "BY", lith: "LT", latv: "LV", esto: "EE", mold: "MD", geor: "GE",
  arme: "AM", azer: "AZ", kaza: "KZ", uzbe: "UZ", kirg: "KG", taji: "TJ",
  mong: "MN", chin: "CN", japa: "JP", kore: "KR", sing: "SG",
  indi: "IN", thai: "TH", viet: "VN", indo: "ID", mala: "MY", phil: "PH",
  camb: "KH", laos: "LA", myan: "MM", aust: "AU", zea: "NZ", braz: "BR",
  arge: "AR", chile: "CL", peru: "PE", colo: "CO", mexi: "MX", egyp: "EG",
  sout: "ZA", nige: "NG", keny: "KE", moro: "MA", isra: "IL", iran: "IR",
  iraq: "IQ", jord: "JO", leba: "LB", kuwa: "KW", oman: "OM", bahra: "BH",
  qata: "QA", cypr: "CY", malt: "MT", icel: "IS", irel: "IE", croa: "HR",
  serb: "RS", slove: "SI", bosn: "BA", mont: "ME", alba: "AL", mace: "MK",
  luxe: "LU", cana: "CA", amer: "US", unit: "US"
};

const IATA_CC = {
  sgp: "SG", hkg: "HK", tpe: "TW", icn: "KR", nrt: "JP", kix: "JP",
  fra: "DE", ams: "NL", lhr: "GB", cdg: "FR", syd: "AU", mel: "AU",
  yyz: "CA", dxb: "AE", bom: "IN", del: "IN", ist: "TR", svo: "RU",
  hel: "FI", arn: "SE", zrh: "CH", vie: "AT", mad: "ES", mxp: "IT",
  lis: "PT", bru: "BE", cph: "DK", osl: "NO", prg: "CZ", bud: "HU",
  otp: "RO", kbp: "UA", ala: "KZ", gru: "BR", eze: "AR", scl: "CL",
  lim: "PE", bog: "CO", mex: "MX", jnb: "ZA", cai: "EG", los: "NG",
  nbo: "KE", tlv: "IL", ruh: "SA", doh: "QA",
  sin: "SG", bkk: "TH", kul: "MY", mnl: "PH", sgn: "VN", han: "VN",
  dps: "ID", cgk: "ID", lax: "US", sfo: "US", jfk: "US", ewr: "US",
  ord: "US", dfw: "US", atl: "US", mia: "US", sea: "US", bos: "US",
  iad: "US", den: "US", phx: "US", las: "US", iah: "US", yvr: "CA",
  yul: "CA", bcn: "ES", fco: "IT", muc: "DE", waw: "PL", sof: "BG",
  ath: "GR", kwi: "KW", mct: "OM", bah: "BH", cpt: "ZA", acc: "GH",
  add: "ET", dar: "TZ", cmn: "MA", alg: "DZ", tun: "TN", gig: "BR",
  ngo: "JP", fuk: "JP", cts: "JP", pus: "KR", khh: "TW", mac: "MO",
  pvg: "CN", pek: "CN", can: "CN", szx: "CN", ctu: "CN", hgh: "CN",
  nkg: "CN", xiy: "CN", wuh: "CN", ckg: "CN", tsn: "CN"
};

// ISO 3166-1 alpha-3 常见码（机场节点名里经常直接写 USA / GBR / DEU）
const ALPHA3_CC = {
  USA: "US", GBR: "GB", DEU: "DE", RUS: "RU", JPN: "JP", SGP: "SG",
  HKG: "HK", TWN: "TW", KOR: "KR", NLD: "NL", FRA: "FR", ITA: "IT",
  ESP: "ES", PRT: "PT", POL: "PL", SWE: "SE", FIN: "FI", NOR: "NO",
  DNK: "DK", CHE: "CH", AUT: "AT", BEL: "BE", CZE: "CZ", SVK: "SK",
  HUN: "HU", ROU: "RO", BGR: "BG", GRC: "GR", TUR: "TR", UKR: "UA",
  BLR: "BY", LTU: "LT", LVA: "LV", EST: "EE", MDA: "MD", GEO: "GE",
  ARM: "AM", AZE: "AZ", KAZ: "KZ", UZB: "UZ", KGZ: "KG", TJK: "TJ",
  TKM: "TM", MNG: "MN", CHN: "CN", IND: "IN", PAK: "PK", BGD: "BD",
  LKA: "LK", NPL: "NP", THA: "TH", VNM: "VN", IDN: "ID", MYS: "MY",
  PHL: "PH", KHM: "KH", LAO: "LA", MMR: "MM", AUS: "AU", NZL: "NZ",
  BRA: "BR", ARG: "AR", CHL: "CL", PER: "PE", COL: "CO", MEX: "MX",
  VEN: "VE", EGY: "EG", ZAF: "ZA", NGA: "NG", KEN: "KE", MAR: "MA",
  ISR: "IL", IRN: "IR", IRQ: "IQ", JOR: "JO", LBN: "LB", KWT: "KW",
  OMN: "OM", BHR: "BH", QAT: "QA", CYP: "CY", MLT: "MT", ISL: "IS",
  IRL: "IE", HRV: "HR", SRB: "RS", SVN: "SI", BIH: "BA", MNE: "ME",
  ALB: "AL", MKD: "MK", LUX: "LU", CAN: "CA", UAE: "AE", KSA: "SA",
  TUN: "TN", DZA: "DZ", LBY: "LY", SDN: "SD", ETH: "ET", GHA: "GH",
  CIV: "CI", CMR: "CM", AGO: "AO", ZMB: "ZM", ZWE: "ZW", MOZ: "MZ",
  MDG: "MG", UGA: "UG", TZA: "TZ", SEN: "SN", MLI: "ML", BFA: "BF",
  NER: "NE", TCD: "TD", SOM: "SO", DJI: "DJ", MRT: "MR", BEN: "BJ",
  RWA: "RW", BDI: "BI", SLE: "SL", LBR: "LR", GIN: "GN", TGO: "TG",
  COG: "CG", COD: "CD", GAB: "GA", GNQ: "GQ", CAF: "CF", SWZ: "SZ",
  LSO: "LS", BWA: "BW", NAM: "NA", MUS: "MU", SYC: "SC", COM: "KM",
  CPV: "CV", URY: "UY", PRY: "PY", BOL: "BO", ECU: "EC", GTM: "GT",
  HTI: "HT", HND: "HN", JAM: "JM", NIC: "NI", PAN: "PA", CRI: "CR",
  CUB: "CU", DOM: "DO", SLV: "SV", BHS: "BS", BRB: "BB", BLZ: "BZ",
  GUY: "GY", SUR: "SR", TTO: "TT", AND: "AD", MCO: "MC", SMR: "SM",
  VAT: "VA", LIE: "LI", GIB: "GI", IMN: "IM", FRO: "FO", GRL: "GL",
  BMU: "BM", VGB: "VG", VIR: "VI", PRI: "PR", CUW: "CW"
};

// 多词写法：两字母码没法覆盖的常见全称
const TEXT_CC = [
  ["united states of america", "US"], ["united states", "US"], ["u.s.a", "US"],
  ["south korea", "KR"], ["north korea", "KP"], ["united kingdom", "GB"],
  ["great britain", "GB"], ["hong kong", "HK"], ["hongkong", "HK"],
  ["new zealand", "NZ"], ["south africa", "ZA"], ["saudi arabia", "SA"],
  ["czech republic", "CZ"], ["costa rica", "CR"], ["sri lanka", "LK"],
  ["san marino", "SM"], ["ivory coast", "CI"], ["cape verde", "CV"],
  ["el salvador", "SV"], ["dominican republic", "DO"], ["puerto rico", "PR"],
  ["bosnia and herzegovina", "BA"], ["trinidad and tobago", "TT"],
  ["united arab emirates", "AE"], ["papua new guinea", "PG"],
  ["democratic republic of the congo", "CD"], ["sierra leone", "SL"],
  ["burkina faso", "BF"], ["equatorial guinea", "GQ"], ["timor-leste", "TL"]
];

// 中文别名 / 俗称
const ZH_ALIAS = [
  ["沙特阿拉伯", "SA"], ["沙特", "SA"], ["阿联酋", "AE"], ["北马其顿", "MK"],
  ["波黑", "BA"], ["南韩", "KR"], ["北韩", "KP"], ["狮城", "SG"],
  ["香江", "HK"], ["宝岛", "TW"], ["湾湾", "TW"], ["印尼", "ID"],
  ["马来", "MY"], ["土澳", "AU"], ["纽村", "NZ"], ["枫叶国", "CA"],
  ["美利坚", "US"], ["英伦", "GB"], ["德意志", "DE"], ["法兰西", "FR"],
  ["美西", "US"], ["美东", "US"], ["欧罗巴", "EU"],
  ["坡县", "SG"], ["战斗民族", "RU"]
];

// 俄语 / 欧洲本地语国名与城市，来自公开机场节点名的常见写法
const LANG_WORDS = [
  ["новая зеландия", "NZ"], ["саудовская аравия", "SA"], ["санкт-петербург", "RU"],
  ["нидерланды", "NL"], ["великобритания", "GB"], ["швейцария", "CH"],
  ["черногория", "ME"], ["македония", "MK"], ["молдавия", "MD"], ["молдова", "MD"],
  ["португалия", "PT"], ["шри-ланка", "LK"], ["индонезия", "ID"], ["австралия", "AU"],
  ["аргентина", "AR"], ["венесуэла", "VE"], ["германия", "DE"], ["бельгия", "BE"],
  ["франция", "FR"], ["финляндия", "FI"], ["швеция", "SE"], ["норвегия", "NO"],
  ["дания", "DK"], ["исландия", "IS"], ["ирландия", "IE"], ["эстония", "EE"],
  ["латвия", "LV"], ["литва", "LT"], ["польша", "PL"], ["чехия", "CZ"],
  ["словакия", "SK"], ["венгрия", "HU"], ["румыния", "RO"], ["болгария", "BG"],
  ["греция", "GR"], ["турция", "TR"], ["украина", "UA"], ["беларусь", "BY"],
  ["россия", "RU"], ["сша", "US"], ["канада", "CA"], ["мексика", "MX"],
  ["бразилия", "BR"], ["чили", "CL"], ["перу", "PE"], ["колумбия", "CO"],
  ["египет", "EG"], ["нигерия", "NG"], ["кения", "KE"], ["марокко", "MA"],
  ["израиль", "IL"], ["иран", "IR"], ["ирак", "IQ"], ["иордания", "JO"],
  ["ливан", "LB"], ["кувейт", "KW"], ["оман", "OM"], ["бахрейн", "BH"],
  ["катар", "QA"], ["кипр", "CY"], ["мальта", "MT"], ["хорватия", "HR"],
  ["сербия", "RS"], ["словения", "SI"], ["албания", "AL"], ["грузия", "GE"],
  ["армения", "AM"], ["азербайджан", "AZ"], ["казахстан", "KZ"], ["узбекистан", "UZ"],
  ["киргизия", "KG"], ["таджикистан", "TJ"], ["туркменистан", "TM"], ["монголия", "MN"],
  ["китай", "CN"], ["гонконг", "HK"], ["тайвань", "TW"], ["япония", "JP"],
  ["корея", "KR"], ["сингапур", "SG"], ["индия", "IN"], ["пакистан", "PK"],
  ["бангладеш", "BD"], ["непал", "NP"], ["таиланд", "TH"], ["вьетнам", "VN"],
  ["малайзия", "MY"], ["филиппины", "PH"], ["камбоджа", "KH"], ["лаос", "LA"],
  ["мьянма", "MM"], ["италия", "IT"], ["испания", "ES"], ["австрия", "AT"],
  ["люксембург", "LU"], ["босния", "BA"],
  ["москва", "RU"], ["петербург", "RU"], ["новосибирск", "RU"], ["владивосток", "RU"],
  ["амстердам", "NL"], ["франкфурт", "DE"], ["берлин", "DE"], ["мюнхен", "DE"],
  ["париж", "FR"], ["мадрид", "ES"], ["рим", "IT"], ["милан", "IT"],
  ["варшава", "PL"], ["прага", "CZ"], ["будапешт", "HU"], ["бухарест", "RO"],
  ["софия", "BG"], ["афины", "GR"], ["хельсинки", "FI"], ["стокгольм", "SE"],
  ["осло", "NO"], ["копенгаген", "DK"], ["цюрих", "CH"], ["вена", "AT"],
  ["брюссель", "BE"], ["рига", "LV"], ["таллин", "EE"], ["вильнюс", "LT"],
  ["белград", "RS"], ["загреб", "HR"], ["скопье", "MK"], ["тирана", "AL"],
  ["ереван", "AM"], ["баку", "AZ"], ["тбилиси", "GE"], ["ташкент", "UZ"],
  ["алматы", "KZ"], ["астана", "KZ"], ["кишинёв", "MD"], ["кишинев", "MD"],
  ["дубай", "AE"], ["оаэ", "AE"], ["тель-авив", "IL"], ["токио", "JP"],
  ["сеул", "KR"], ["бангкок", "TH"], ["джакарта", "ID"], ["манила", "PH"],
  ["юар", "ZA"], ["стамбул", "TR"], ["лондон", "GB"],
  ["англия", "GB"], ["киев", "UA"], ["минск", "BY"],
  // 欧洲本地语写法
  ["deutschland", "DE"], ["österreich", "AT"], ["schweiz", "CH"], ["nederland", "NL"],
  ["belgië", "BE"], ["belgique", "BE"], ["polska", "PL"], ["suomi", "FI"],
  ["sverige", "SE"], ["norge", "NO"], ["danmark", "DK"], ["türkiye", "TR"],
  ["turkiye", "TR"], ["españa", "ES"], ["italia", "IT"], ["românia", "RO"],
  ["magyarország", "HU"], ["ελλάδα", "GR"], ["hrvatska", "HR"], ["srbija", "RS"],
  ["slovenija", "SI"], ["българия", "BG"], ["україна", "UA"]
];

// 常见国家顶级域，最后一级兜底用；io/co/me/tv/cc 这类通用域故意不收录
const CC_TLD = {
  hk: "HK", tw: "TW", mo: "MO", jp: "JP", kr: "KR", sg: "SG", cn: "CN",
  ru: "RU", ir: "IR", de: "DE", nl: "NL", fr: "FR", uk: "GB", it: "IT",
  es: "ES", pl: "PL", se: "SE", fi: "FI", no: "NO", dk: "DK", ch: "CH",
  at: "AT", be: "BE", cz: "CZ", ro: "RO", ua: "UA", kz: "KZ", vn: "VN",
  th: "TH", id: "ID", my: "MY", ph: "PH", in: "IN", au: "AU", nz: "NZ",
  br: "BR", mx: "MX", ar: "AR", tr: "TR", ae: "AE", sa: "SA", il: "IL",
  gr: "GR", pt: "PT", hu: "HU", bg: "BG", hr: "HR", rs: "RS", lt: "LT",
  lv: "LV", ee: "EE", md: "MD", by: "BY", ge: "GE", am: "AM", az: "AZ",
  uz: "UZ", kg: "KG", tj: "TJ", tm: "TM", mn: "MN", pk: "PK", bd: "BD",
  lk: "LK", np: "NP", kh: "KH", la: "LA", mm: "MM", za: "ZA", eg: "EG",
  ng: "NG", ke: "KE", ma: "MA", cl: "CL", pe: "PE", ec: "EC", uy: "UY",
  py: "PY", bo: "BO", cr: "CR", pa: "PA", pr: "PR", do: "DO", gt: "GT",
  is: "IS", ie: "IE", lu: "LU", mt: "MT", cy: "CY", sk: "SK", si: "SI",
  ba: "BA", me: "ME", mk: "MK", al: "AL", jo: "JO", lb: "LB", kw: "KW",
  om: "OM", bh: "BH", qa: "QA", ve: "VE", tt: "TT", bs: "BS", jm: "JM",
  ht: "HT", hn: "HN", ni: "NI", sv: "SV", cu: "CU", sr: "SR", gy: "GY",
  bz: "BZ", bm: "BM", gl: "GL", fo: "FO", ad: "AD", gi: "GI", li: "LI",
  mc: "MC", sm: "SM", va: "VA", im: "IM"
};

function regionByCode(code, regionMap, outList) {
  const cc = CC_ALIAS[code] || String(code || "").toUpperCase();
  if (!EN_SET.has(cc)) return null;

  // 优先按 outList 取（outList 与 EN 同序），不受 in= 参数影响
  const index = EN.indexOf(cc);
  const mapped = index >= 0 ? outList[index] : "";
  return mapped || regionMap[cc] || null;
}

// 大陆城市拼音缩写与国家码撞车（bj=北京/贝宁、sz=深圳/斯威士兰、cd=成都/刚果金、
// nj=南京/尼日尔、km=昆明/科摩罗、sy=沈阳/叙利亚），这类标签不按国家码判
const PINYIN_CC_BLACKLIST = new Set(["BJ", "SZ", "CD", "NJ", "KM", "SY"]);

function codeFromLabel(label) {
  if (!label) return null;

  // au / hk / sg 这种纯两字母标签，权重最高
  let matched = label.match(/^([a-z]{2})$/);
  if (matched && EN_SET.has(matched[1].toUpperCase()) && !PINYIN_CC_BLACKLIST.has(matched[1].toUpperCase())) {
    return { cc: matched[1].toUpperCase(), score: 3 };
  }

  // au1 / sg-02 / de-fra / us-east-1 / jp-tokyo
  // 必须有分隔符或数字，避免 node / free 这类单词被拆成国家码
  matched = label.match(/^([a-z]{2})(?:\d{1,3}|[-_](?:\d{1,3}|[a-z]{2,12}(?:[-_]?\d{1,3})?))$/);
  if (matched && EN_SET.has(matched[1].toUpperCase()) && !PINYIN_CC_BLACKLIST.has(matched[1].toUpperCase())) {
    return { cc: matched[1].toUpperCase(), score: 2 };
  }

  // 三字 IATA 机场码：sgp / hkg / fra / ams / lhr …（fra1 这类带数字的也算）
  const bareLabel = label.replace(/\d+$/, "");

  if (IATA_CC[bareLabel]) return { cc: IATA_CC[bareLabel], score: 2 };

  // 国家词干：swed / ger / ned / fran …
  if (STEM_CC[bareLabel]) return { cc: STEM_CC[bareLabel], score: 2 };

  // 标签切段查地区码：node-hk / east-us / fra-node
  const segments = label.split(/[-_]/);

  if (segments.length > 1) {
    for (let i = segments.length - 1; i >= 0; i -= 1) {
      const segment = segments[i].replace(/\d+$/, "");
      const upper = segment.toUpperCase();

      if (/^[a-z]{2}$/.test(segment) && EN_SET.has(upper) &&
          !PINYIN_CC_BLACKLIST.has(upper) && !AMBIGUOUS_CC.has(upper)) {
        return { cc: upper, score: 2 };
      }

      if (IATA_CC[segment]) return { cc: IATA_CC[segment], score: 2 };
      if (STEM_CC[segment]) return { cc: STEM_CC[segment], score: 2 };
    }
  }

  // 标签里带城市 / 国名：要求整词边界，防 indianapolis 含 india、superuser 含 peru
  for (let i = 0; i < SERVER_CITY_WORDS.length; i += 1) {
    const word = SERVER_CITY_WORDS[i][0];
    const at = label.indexOf(word);

    if (at === -1) continue;

    const before = label.charAt(at - 1);
    const after = label.charAt(at + word.length);
    const beforeOk = at === 0 || before === "-" || before === "_";
    const afterOk = after === "" || after === "-" || after === "_" || /\d/.test(after);

    if (beforeOk && afterOk) {
      return { cc: SERVER_CITY_WORDS[i][1], score: 2 };
    }
  }

  return null;
}

function regionFromServer(node, regionMap, outList) {
  const host = String(node.server || "").trim().toLowerCase().replace(/\.$/, "");
  if (!host) return null;

  if (!ProxyUtils.isIP(host)) {
    const labels = host.split(".");
    let best = null;

    labels.forEach((label, index) => {
      const hit = codeFromLabel(label);

      if (!hit) return;

      // 分数高者优先；同分取靠右的标签（更接近主域）
      if (!best || hit.score > best.score || (hit.score === best.score && index > best.index)) {
        best = { cc: hit.cc, score: hit.score, index };
      }
    });

    if (!best) {
      const tld = labels[labels.length - 1];
      if (CC_TLD[tld]) best = { cc: CC_TLD[tld], score: 1 };
    }

    const region = best ? regionByCode(best.cc, regionMap, outList) : null;
    if (region) return region;
  }

  if (mmdb) {
    const ip = node._IP || node._IPv4 || node._IPv6 || host;

    if (ProxyUtils.isIP(ip)) {
      try {
        const region = regionByCode(mmdb.geoip(ip), regionMap, outList);
        if (region) return region;
      } catch (err) {
        return null;
      }
    }
  }

  return null;
}

function regionFromAlias(text, regionMap, outList) {
  const raw = String(text || "");
  if (!raw) return null;

  const upper = raw.toUpperCase();

  // ISO3：整词匹配，避免把普通单词里的三字母片断当国家
  const tokens = upper.match(/(?:^|[^A-Z])[A-Z]{3}(?![A-Z])/g) || [];

  for (let i = 0; i < tokens.length; i += 1) {
    const code = tokens[i].replace(/[^A-Z]/g, "");
    if (ALPHA3_CC[code]) {
      const region = regionByCode(ALPHA3_CC[code], regionMap, outList);
      if (region) return region;
    }
  }

  if (/(?:^|[^A-Z])UK(?![A-Z])/.test(upper)) {
    const region = regionByCode("GB", regionMap, outList);
    if (region) return region;
  }

  for (let i = 0; i < TEXT_CC.length; i += 1) {
    if (upper.includes(TEXT_CC[i][0].toUpperCase())) {
      const region = regionByCode(TEXT_CC[i][1], regionMap, outList);
      if (region) return region;
    }
  }

  for (let i = 0; i < ZH_ALIAS.length; i += 1) {
    if (raw.includes(ZH_ALIAS[i][0])) {
      const region = regionByCode(ZH_ALIAS[i][1], regionMap, outList);
      if (region) return region;
    }
  }

  return null;
}

function regionFromLanguage(text, regionMap, outList) {
  const source = String(text || "").toLowerCase();
  if (!source) return null;

  for (let i = 0; i < LANG_WORDS.length; i += 1) {
    if (source.includes(LANG_WORDS[i][0])) {
      const region = regionByCode(LANG_WORDS[i][1], regionMap, outList);
      if (region) return region;
    }
  }

  return null;
}

function isTransitNode(name) {
  return TRANSIT_ROUTE_REGEX.test(String(name || ""));
}

function normalizeRegionText(name) {
  let result = String(name || "");

  TRANSIT_NORMALIZE_RULES.forEach((item) => {
    const region = item[0];
    const regex = item[1];

    regex.lastIndex = 0;

    if (regex.test(result)) {
      regex.lastIndex = 0;
      result = result.replace(regex, region);
    }
  });

  regionRules.forEach((item) => {
    const region = item[0];
    const regex = item[1];

    regex.lastIndex = 0;

    if (regex.test(result)) {
      regex.lastIndex = 0;
      result = result.replace(regex, region);
    }
  });

  return result;
}

const UNLOCK_CANONICAL = {
  netflix: "Netflix", disney: "Disney", "disney+": "Disney+", hbo: "HBO",
  "prime video": "Prime Video", youtube: "YouTube",
  "youtube premium": "YouTube Premium", openai: "OpenAI", chatgpt: "ChatGPT",
  gpt: "GPT", claude: "Claude", gemini: "Gemini", copilot: "Copilot",
  bard: "Bard", deepseek: "DeepSeek", kimi: "Kimi"
};

function extractUnlockTags(name) {
  const matches = String(name || "").match(new RegExp(unlockRegex.source, "gi"));
  if (!matches) return "";

  const unique = [];

  matches.forEach((item) => {
    const raw = String(item || "").trim().replace(/\s+/g, " ");
    const tag = UNLOCK_CANONICAL[raw.toLowerCase()] || raw;
    if (tag && !unique.includes(tag)) unique.push(tag);
  });

  return unique.join(" ");
}

function extractRateTag(name) {
  if (!(bl || blbz)) return "";

  const text = String(name || "");
  const normalMatch = text.match(/((倍率|X|x|×|ˣ)[\s:：]*((\d{1,3}\.)?\d+))|((\d{1,3}\.)?\d+)(倍|X|x|×|ˣ)/);
  let number = "";

  if (normalMatch) {
    const numberMatch = normalMatch[0].match(/(\d[\d.]*)/);
    if (numberMatch) number = numberMatch[0];
  }

  if (!number) {
    const superscriptMatch = text.match(/([¹²³⁴⁵⁶⁷⁸⁹⁰]+)ˣ|ˣ([¹²³⁴⁵⁶⁷⁸⁹⁰]+)/);

    if (superscriptMatch) {
      const source = superscriptMatch[1] || superscriptMatch[2] || "";
      const digitMap = {
        "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5",
        "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁰": "0"
      };

      number = source.split("").map((character) => digitMap[character] || "").join("");
    }
  }

  if (!number || parseFloat(number) === 1) return "";
  return blbz ? `${number}倍率` : `${number}×`;
}

function extractSpeedTag(name) {
  if (!blcs) return "";

  const speedMatch = String(name || "").match(/(\d+(?:\.\d+)?)\s*([GM]bps)/i);
  return speedMatch ? `${speedMatch[1]}${speedMatch[2].toUpperCase() === "GBPS" ? "Gbps" : "Mbps"}` : "";
}

function extractFixedTag(name) {
  if (!blgd) return "";

  const result = [];

  regexArray.forEach((regex, index) => {
    if (regex.test(String(name || "")) && !result.includes(valueArray[index])) {
      result.push(valueArray[index]);
    }
  });

  return result.join(FGF);
}

function extractRetainTags(originalName) {
  if (!BLKEY) return "";

  const result = [];
  const rules = BLKEY.split("+").filter((item) => item !== "");

  rules.forEach((rule) => {
    const separatorIndex = rule.indexOf(">");

    if (separatorIndex === -1) {
      if (originalName.includes(rule) && !result.includes(rule)) {
        result.push(rule);
      }
      return;
    }

    const source = rule.slice(0, separatorIndex);
    const target = rule.slice(separatorIndex + 1);

    if (source && originalName.includes(source)) {
      const output = target || source;
      if (output && !result.includes(output)) result.push(output);
    }
  });

  return result.join(FGF);
}

function setBlockQuic(node) {
  if (blockquic === "on" || blockquic === "off") {
    node["block-quic"] = blockquic;
  } else {
    delete node["block-quic"];
  }
}

function shouldRemoveChinaMainland(name) {
  const text = String(name || "");

  if (isTransitNode(text)) return false;
  if (KEEP_HMT_REGEX.test(text)) return false;

  return MAINLAND_FULL_REGEX.test(text) || MAINLAND_SHORT_CODE_REGEX.test(text);
}

function sortSpecialNodes(proxies) {
  const normal = [];
  const special = [];

  proxies.forEach((proxy, index) => {
    const priority = specialRegex.findIndex((regex) => regex.test(String(proxy.name || "")));
    const item = { proxy, index, priority };

    if (priority === -1) normal.push(item);
    else special.push(item);
  });

  special.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;

    const nameOrder = String(a.proxy.name || "").localeCompare(String(b.proxy.name || ""));
    return nameOrder || a.index - b.index;
  });

  return normal.concat(special).map((item) => item.proxy);
}

function removeSingleRegionNumber(name, region) {
  const text = String(name || "");
  let searchFrom = 0;

  while (searchFrom <= text.length) {
    const position = text.indexOf(region, searchFrom);

    if (position === -1) return text;

    let cursor = position + region.length;

    // 跳过紧随其后的协议标记（V4 / V6），否则会被当成序号前的字符
    let tagCursor = cursor;

    if (FGF && text.startsWith(FGF, cursor)) tagCursor = cursor + FGF.length;

    const tag = text.slice(tagCursor, tagCursor + 2);

    if (tag === "V4" || tag === "V6") cursor = tagCursor + 2;

    if (SN) {
      if (!text.startsWith(SN, cursor)) {
        searchFrom = position + region.length;
        continue;
      }
      cursor += SN.length;
    }

    const number = text.slice(cursor, cursor + 2);

    if (!/^\d{2}$/.test(number)) {
      searchFrom = position + region.length;
      continue;
    }

    // 只删「分隔符 + 序号」，保留地区名与协议标记
    let head = text.slice(0, cursor);

    if (SN && head.endsWith(SN)) head = head.slice(0, head.length - SN.length);

    return head + text.slice(cursor + 2);
  }

  return text;
}

// ==========================================================================
// IP 协议版本标注（xy）
// ==========================================================================

const XY_TAG_V6 = "V6";
const XY_TAG_V4 = "V4";

function xyIsV6Literal(server) {
  const text = String(server || "").trim().replace(/^\[|\]$/g, "");

  if (!text.includes(":")) return false;

  return /^[0-9a-fA-F:.]+$/.test(text);
}

// 兼容 Sub-Store 内部值（ipv6 / ipv6-prefer）与 Surge 导出值（v6-only / prefer-v6）
function xyFromIpVersion(value) {
  const version = String(value || "").trim().toLowerCase();

  if (!version || version === "dual") return "";

  if (["ipv6", "v6", "v6-only", "prefer-v6", "ipv6-prefer"].includes(version)) return XY_TAG_V6;

  if (["ipv4", "v4", "v4-only", "prefer-v4", "ipv4-prefer"].includes(version)) return XY_TAG_V4;

  return "";
}

function xyTagOf(node, originalName) {
  if (node._IPv6) return XY_TAG_V6;
  if (node._IPv4) return XY_TAG_V4;
  if (xyIsV6Literal(node.server)) return XY_TAG_V6;

  const flag = node.ipv6 === undefined ? node.IPv6 : node.ipv6;

  if (flag === true || flag === "true" || flag === 1 || flag === "1") return XY_TAG_V6;

  const byVersion = xyFromIpVersion(node["ip-version"] || node.ipVersion);

  if (byVersion) return byVersion;

  if (/(^|[^a-z0-9])(v6|ipv6)([^a-z0-9]|$)/i.test(String(originalName || ""))) return XY_TAG_V6;

  return XY_TAG_V4;
}

// ==========================================================================
// 主函数
// ==========================================================================

function operator(pro) {
  let proxies = Array.isArray(pro) ? pro : [];

  // 「域名解析」操作会把 server 换成 IP 并记下 _domain；默认还原，避免钉死 CDN
  if (xy && !xysv) {
    proxies.forEach((node) => {
      if (node._domain && node._domain !== node.server) {
        node.server = node._domain;
        node.resolved = false;
      }
    });
  }

  if (jdqcyg) {
    proxies = dedupeByServer(proxies);
  } else if (jdqc) {
    proxies = dedupeByEndpoint(proxies);
  }

  if (jjdqc) return proxies;

  if (pcgn) {
    proxies = proxies.filter((node) => !shouldRemoveChinaMainland(node.name));
  }

  if (clear || nx || blnx) {
    proxies = proxies.filter((node) => {
      const nodeName = String(node.name || "");

      if (clear && nameclear.test(nodeName)) return false;
      if (nx && namenx.test(nodeName)) return false;
      if (blnx && !nameblnx.test(nodeName)) return false;

      return true;
    });
  }

  if (geo && !mmdb) {
    try {
      mmdb = new ProxyUtils.MMDB();
    } catch (err) {
      mmdb = null;
    }
  }

  const outList = getList(outputName);
  const inputLists = inname ? [getList(inname)] : [ZH, FG, QC, EN];
  const regionMap = buildRegionMap(outList);

  proxies.forEach((node) => {
    const originalName = String(node.name || "");
    const normalizedName = normalizeRegionText(originalName);

    let region = findMappedRegion(originalName, regionMap, inputLists);

    if (!region) {
      region = findMappedRegion(normalizedName, regionMap, inputLists);
    }

    if (!region && !inname) {
      region = findMappedRegion(normalizedName, regionMap, [ZH, FG, QC, EN]);
    }

    if (!region && !inname) {
      region = regionFromAlias(originalName, regionMap, outList);
    }

    if (!region && !inname) {
      region = regionFromLanguage(originalName, regionMap, outList);
    }

    if (!region && srv) {
      region = regionFromServer(node, regionMap, outList);
    }

    node._originalName = originalName;
    node._normalizedName = normalizedName;
    node._region = region || null;
    node._transit = isTransitNode(originalName);
  });

  const groups = {};
  const groupOrder = [];

  proxies.forEach((node) => {
    const region = node._region || "__unmatched__";

    if (!groups[region]) {
      groups[region] = [];
      groupOrder.push(region);
    }

    groups[region].push(node);
  });

  proxies = [];

  groupOrder.forEach((region) => {
    proxies = proxies.concat(groups[region]);
  });

  const regionCount = {};
  const regionTotal = {};

  if (numone) {
    proxies.forEach((node) => {
      if (node._region) {
        regionTotal[node._region] = (regionTotal[node._region] || 0) + 1;
      }
    });
  }

  proxies.forEach((node) => {
    setBlockQuic(node);

    const originalName = node._originalName;
    const normalizedName = node._normalizedName;
    const region = node._region;

    if (!region) {
      node.name = nm ? (FNAME ? `${FNAME}${FGF}${normalizedName}` : normalizedName) : null;
      return;
    }

    let flag = "";

    if (addflag && outputName !== "gq") {
      const index = outList.indexOf(region);

      if (index !== -1) {
        flag = FG[index] === "🇹🇼" ? "🇨🇳" : FG[index];
      }
    }

    regionCount[region] = (regionCount[region] || 0) + 1;

    const number = String(regionCount[region]).padStart(2, "0");
    const xyTag = xy ? xyTagOf(node, node._originalName) : "";
    const regionWithNumber = xyTag
      ? `${region}${FGF}${xyTag}${SN}${number}`
      : `${region}${SN}${number}`;

    const parts = [
      regionWithNumber,
      extractRetainTags(originalName),
      extractRateTag(normalizedName),
      jsjd ? extractUnlockTags(normalizedName) : "",
      extractSpeedTag(normalizedName),
      extractFixedTag(normalizedName),
      node._transit ? "中转" : ""
    ].filter((item) => item !== "");

    let finalName = parts.join(FGF);

    if (FNAME && flag) {
      finalName = nf
        ? `${flag}${FGF}${FNAME}${FGF}${finalName}`
        : `${FNAME}${FGF}${flag}${FGF}${finalName}`;
    } else if (FNAME) {
      finalName = `${FNAME}${FGF}${finalName}`;
    } else if (flag) {
      finalName = `${flag}${FGF}${finalName}`;
    }

    node.name = finalName;
  });

  proxies = proxies.filter((node) => node.name !== null);

  if (numone) {
    proxies.forEach((node) => {
      if (node._region && regionTotal[node._region] === 1) {
        node.name = removeSingleRegionNumber(node.name, node._region);
      }
    });
  }

  if (blpx) proxies = sortSpecialNodes(proxies);

  proxies.forEach((node) => {
    delete node._originalName;
    delete node._normalizedName;
    delete node._region;
    delete node._transit;
  });

  return proxies;
}
