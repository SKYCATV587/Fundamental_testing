/*

 @name    : 锅巴汉化 - Web汉化插件
 @author  : 麦子、JAR、小蓝、好阳光的小锅巴
 @version : V0.6.1 - 2019-07-09
 @website : http://www.g8hh.com
 @idle games : http://www.gityx.com
 @QQ Group : 627141737

*/

var CNITEM_DEBUG = 0;
function cnItemByTag(text, itemgroup, node, textori){
	for (let i in itemgroup){
		if (i[0] == '.') { //匹配节点及其父节点的class
			let current_node = node;
			while (current_node){
				if ( current_node.classList && current_node.classList.contains(i.substr(1)) ){
					return itemgroup[i];
				}
				else if( current_node.parentElement && current_node.parentElement != document.documentElement ) {
					current_node = current_node.parentElement;
				}
				else {
					break;
				}
			}
		}
		else if (i[0] == '#'){ //匹配节点及其父节点的id
			let current_node = node;
			while (current_node){
				if ( current_node.id == i.substr(1) ){
					return itemgroup[i];
				}
				else if( current_node.parentElement && current_node.parentElement != document.documentElement ) {
					current_node = current_node.parentElement;
				}
				else {
					break;
				}
			}
		}
		else if (i[0] == '$'){	//执行document.querySelector
			if (document.querySelector(i.substr(1)) != null){
				return itemgroup[i];
			}
		}
		else if (i[0] == '*'){	//搜索原始文本
			if ( textori.includes(i.substr(1)) ){
				return itemgroup[i];
			}
		}
		// and more ...
		else{
			CNITEM_DEBUG && console.log({text, itemgroup, dsc:"不识别的标签" + i})
		}
	}
	return null;
}

//2.采集新词
//20190320@JAR  rewrite by 麦子
var cnItem = function (text, node) {

    if (typeof (text) != "string")
        return text;
	let textori = text;
    // 完整译文优先，保留文本节点两侧的空白（包括不换行空格）。
    var keyText = text.trim();
    var direct = cnItems[text];
    if (typeof direct === 'string' && /[\u4e00-\u9fff]/.test(direct)) return direct;
    if (keyText && keyText !== text) {
        direct = cnItems[keyText];
        if (typeof direct === 'string' && /[\u4e00-\u9fff]/.test(direct)) {
            return text.replace(keyText, function () { return direct; });
        }
    }
    if (typeof cnBeforeAffixes !== 'undefined') {
        for (const [pattern, replacement] of cnBeforeAffixes) {
            if (pattern.test(text)) return text.replace(pattern, replacement);
        }
    }
    //处理前缀
    let text_prefix = "";
    for (let prefix in cnPrefix) {
        if (text.substr(0, prefix.length) === prefix) {
            text_prefix += cnPrefix[prefix];
            text = text.substr(prefix.length);
        }
    }
    //处理后缀
    let text_postfix = "";
    for (let postfix in cnPostfix) {
        if (text.substr(-postfix.length) === postfix) {
            text_postfix = cnPostfix[postfix] + text_postfix;
            text = text.substr(0, text.length - postfix.length);
        }
    }
    //处理正则后缀
    let text_reg_exclude_postfix = "";
    for (let reg of cnExcludePostfix) {
        let result = text.match(reg);
        if (result) {
            text_reg_exclude_postfix = result[0] + text_reg_exclude_postfix;
            text = text.substr(0, text.length - result[0].length);
        }
    }

    //检验字典是否可存
    if (!cnItems._OTHER_) cnItems._OTHER_ = [];

    //检查是否排除
    for (let reg of cnExcludeWhole) {
        if (reg.test(text)) {
            return text_prefix + text + text_reg_exclude_postfix + text_postfix;;
        }
    }

    //尝试正则替换
    for (let [key, value] of cnRegReplace.entries()) {
        if (key.test(text)) {
            return text_prefix + text.replace(key, value) + text_reg_exclude_postfix + text_postfix;
        }
    }

    //遍历尝试匹配
    for (let i in cnItems) {
        //字典已有词汇或译文、且译文不为空，则返回译文
        if (typeof(cnItems[i]) == "string" && (text == i || text == cnItems[i])){
			return text_prefix + cnItems[i] + text_reg_exclude_postfix + text_postfix;
		} else if ( typeof(cnItems[i]) == "object" && text == i ){
			let result = cnItemByTag(i, cnItems[i], node, textori);
			if (result != null){
				return text_prefix + result + text_reg_exclude_postfix + text_postfix;
			} else {
				CNITEM_DEBUG && console.log({text:i, cnitem:cnItems[i], node});
			}
		} else {
            // continue;
        }
    }

    //调整收录的词条，0=收录原文，1=收录去除前后缀的文本
    let save_cfg = 1;
    let save_text = save_cfg ? text : textori;
    //遍历生词表是否收录
    for (
        let i = 0; i < cnItems._OTHER_.length; i++
    ) {
        //已收录则直接返回
        if (save_text == cnItems._OTHER_[i])
            return text_prefix + text + text_reg_exclude_postfix + text_postfix;
    }

    if (cnItems._OTHER_.length < 1000) {
        //未收录则保存
        cnItems._OTHER_.push(save_text);
        cnItems._OTHER_.sort(
            function (a, b) {
                return a.localeCompare(b)
            }
        );
    }

    //开启生词打印
        CNITEM_DEBUG && console.log(
            '有需要汉化的英文：', text
        );

    //返回生词字串
    return text_prefix + text + text_reg_exclude_postfix + text_postfix;
};

transTaskMgr = {
    tasks: [],
    addTask: function (node, attr, text) {
        this.tasks.push({
            node,
            attr,
            text
        })
    },
    doTask: function () {
        let task = null;
        while (task = this.tasks.pop())
            task.node[task.attr] = task.text;
    },
}

function TransSubTextNode(node) {
    if (node.childNodes.length > 0) {
        for (let subnode of node.childNodes) {
            if (subnode.nodeName === "#text") {
                let text = subnode.textContent;
                let cnText = cnItem(text, subnode);
                cnText !== text && transTaskMgr.addTask(subnode, 'textContent', cnText);
                //console.log(subnode);
            } else if (subnode.nodeName !== "SCRIPT" && subnode.nodeName !== "STYLE" && subnode.nodeName !== "TEXTAREA") {
                if (!subnode.childNodes || subnode.childNodes.length == 0) {
                    let text = subnode.innerText;
                    let cnText = cnItem(text, subnode);
                    cnText !== text && transTaskMgr.addTask(subnode, 'innerText', cnText);
                    //console.log(subnode);
                } else {
                    TransSubTextNode(subnode);
                }
            } else {
                // do nothing;
            }
        }
    }
}

! function () {
    console.log("加载汉化模块");

    let observer_config = {
        attributes: false,
        characterData: true,
        childList: true,
        subtree: true
    };
    let targetNode = document.body;
    //汉化静态页面内容
    TransSubTextNode(targetNode);
    transTaskMgr.doTask();
    //监听页面变化并汉化动态内容
    let observer = new MutationObserver(function (e) {
        //window.beforeTransTime = performance.now();
        observer.disconnect();
        for (let mutation of e) {
            if (mutation.target.nodeName === "SCRIPT"|| mutation.target.nodeName === "STYLE" || mutation.target.nodeName === "TEXTAREA") continue;
			if (mutation.target.nodeName === "#text") {
                mutation.target.textContent = cnItem(mutation.target.textContent, mutation.target);
            } else if (!mutation.target.childNodes || mutation.target.childNodes.length == 0) {
                mutation.target.innerText = cnItem(mutation.target.innerText, mutation.target);
            } else if (mutation.addedNodes.length > 0) {
                for (let node of mutation.addedNodes) {
                    if (node.nodeName === "#text") {
                        node.textContent = cnItem(node.textContent, node);
                        //console.log(node);
                    } else if (node.nodeName !== "SCRIPT" && node.nodeName !== "STYLE" && node.nodeName !== "TEXTAREA") {
                        if (!node.childNodes || node.childNodes.length == 0) {
							if (node.innerText)
								node.innerText = cnItem(node.innerText, node);
                        } else {
                            TransSubTextNode(node);
                        }
                    }
                }
            }
        }
        transTaskMgr.doTask();
        observer.observe(targetNode, observer_config);
        //window.afterTransTime = performance.now();
        //console.log("捕获到页面变化并执行汉化，耗时" + (afterTransTime - beforeTransTime) + "毫秒");
    });
    observer.observe(targetNode, observer_config);
}();

/* ==== 多行文本逐行汉化补丁（由汉化补全脚本追加） ==== */
(function () {
    var baseCnItem = cnItem;
    var LATIN = /[A-Za-z]/;
    // 仅当整段确实被翻译成中文时才算数：
    // 否则像 " Cosmons" 这类后缀替换会让整段被误判为“已翻译”，从而跳过逐行汉化。
    function translatedEnough(s) {
        var cjk = s.match(/[\u4e00-\u9fff]/g);
        if (!cjk || cjk.length < 2) return false;
        var compact = s.replace(/\s+/g, '');
        return cjk.length / Math.max(1, compact.length) >= 0.15;
    }
    function transLine(line, node) {
        if (!line || !LATIN.test(line)) return line;
        var m = line.match(/^(\s*)([\s\S]*?)(\s*)$/);
        var lead = m[1], core = m[2], tail = m[3];
        if (!core) return line;
        var out = baseCnItem(core, node);
        return out === core ? line : lead + out + tail;
    }
    cnItem = function (text, node) {
        if (typeof text !== 'string') return text;
        var norm = text.indexOf('\r') === -1 ? text : text.replace(/\r\n/g, '\n');
        var whole = baseCnItem(norm, node);
        if (whole !== norm && translatedEnough(whole)) return whole;
        if (norm.indexOf('\n') === -1) return whole;
        var lines = norm.split('\n');
        var changed = false;
        for (var i = 0; i < lines.length; i++) {
            var t = transLine(lines[i], node);
            if (t !== lines[i]) { lines[i] = t; changed = true; }
        }
        return changed ? lines.join('\n') : whole;
    };
})();

/* ==== 合并按钮说明：真假真空提示整体汉化 ====
   这两句是带内联 <span> 的 HTML，会被拆成多个文本节点各自匹配，
   从而出现「返回到假Vacuum state by Merging星系」「真空decaying into its 真state」这类中英混杂。
   这里按整段识别后整体替换，颜色用的 span 保持原样。 */
(function () {
    var RULES = [
        {
            test: /Vacuum state by|there are no direct rewards/,
            html: '通过把 <span class="grayText">星系</span> <span class="darkvioletText">合并</span> 在一起，可返回到 <span class="redText">假</span> 真空状态，但没有直接奖励'
        },
        {
            test: /decaying into its|will result in/,
            html: '试图把 <span class="grayText">星系</span> <span class="darkvioletText">合并</span> 在一起，会导致 <span class="orchidText">真空</span> 衰减到 <span class="greenText">真</span> 状态'
        },
        {
            test: /create even bigger Structures/,
            html: '试图把 <span class="grayText">星系</span> <span class="darkvioletText">合并</span> 在一起以创建更大的结构。可能产生严重后果'
        }
    ];
    function fix() {
        var el = document.getElementById('mergeFalse');
        if (!el) return;
        var txt = el.textContent;
        for (var i = 0; i < RULES.length; i++) {
            if (RULES[i].test.test(txt)) { el.innerHTML = RULES[i].html; return; }
        }
    }
    function start() {
        var el = document.getElementById('mergeFalse');
        if (!el) return;
        new MutationObserver(fix).observe(el, { childList: true, subtree: true, characterData: true });
        fix();
    }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();

/* ==== 属性文本汉化补丁（data-title / title / aria-label / alt / placeholder）
   原版 core.js 只处理文本节点与 innerText，提示气泡与无障碍标签仍是英文。
   这里在属性变化时同步翻译，且只写回属性、不参与任何游戏逻辑判断。 */
(function () {
    var ATTRS = ['data-title', 'title', 'aria-label', 'alt', 'placeholder'];
    var translating = false;
    function transAttrValue(v) {
        if (typeof v !== 'string' || !/[A-Za-z]/.test(v)) return v;
        if (v.indexOf('&NewLine;') !== -1) {
            return v.split('&NewLine;').map(transAttrValue).join('&NewLine;');
        }
        return cnItem(v, null);
    }
    function transElement(el) {
        if (!el || !el.attributes || el.closest('script, style, textarea')) return;
        for (var i = 0; i < ATTRS.length; i++) {
            var a = ATTRS[i];
            if (!el.hasAttribute(a)) continue;
            var old = el.getAttribute(a);
            var next = transAttrValue(old);
            if (next !== old) el.setAttribute(a, next);
        }
    }
    function transTree(root) {
        if (!root) return;
        if (root.nodeType === 1) transElement(root);
        if (root.querySelectorAll) {
            var all = root.querySelectorAll('[' + ATTRS.join('],[') + ']');
            for (var i = 0; i < all.length; i++) transElement(all[i]);
        }
    }
    function start() {
        transTree(document.body);
        var obs = new MutationObserver(function (records) {
            if (translating) return;
            translating = true;
            try {
                for (var i = 0; i < records.length; i++) {
                    var r = records[i];
                    if (r.type === 'attributes') {
                        if (ATTRS.indexOf(r.attributeName) !== -1) transElement(r.target);
                    } else if (r.type === 'childList') {
                        for (var j = 0; j < r.addedNodes.length; j++) {
                            var n = r.addedNodes[j];
                            if (n.nodeType === 1) transTree(n);
                        }
                    }
                }
            } finally { translating = false; }
        });
        obs.observe(document.body, {
            attributes: true,
            attributeFilter: ATTRS,
            childList: true,
            subtree: true
        });
    }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
