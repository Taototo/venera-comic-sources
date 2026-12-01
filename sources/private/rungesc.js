/** @type {import('../_venera_.js')} */
class PrivateRungesc extends ComicSource {
  name = "香香漫画（18+）";
  key = "private_rungesc";
  version = "1.0.0";
  minAppVersion = "1.0.0";
  url = "https://raw.githubusercontent.com/Taototo/venera-comic-sources/main/sources/private/rungesc.js?v=1.0.0";
  baseUrl = "https://www.rungesc.com";

  get headers() {
    return {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      Referer: this.baseUrl + "/",
    };
  }

  absoluteUrl(value) {
    if (!value) return "";
    value = String(value);
    if (/^https?:\/\//i.test(value)) return value;
    if (value.indexOf("//") === 0) return "https:" + value;
    return this.baseUrl + (value.indexOf("/") === 0 ? "" : "/") + value;
  }

  textOf(node) {
    return node && node.text ? String(node.text).replace(/\s+/g, " ").trim() : "";
  }

  attribute(node, name) {
    return node && node.attributes ? node.attributes[name] || "" : "";
  }

  async request(path) {
    let res = await Network.get(this.absoluteUrl(path), this.headers);
    if (res.status !== 200) throw "香香漫画请求失败: " + res.status;
    return res;
  }

  pageUrl(path, page) {
    let value = String(path || "/category/").replace(/\/+$/, "");
    let current = Number(page) || 1;
    if (current <= 1) return value;
    return value.indexOf("/search/") === 0 ? value + "/" + current : value + "/page/" + current;
  }

  parseComic(item) {
    let link = item.querySelector(".comic__title a[href]") || item.querySelector("a.cover[href]");
    let image = item.querySelector("a.cover img") || item.querySelector("img");
    let id = this.attribute(link, "href");
    let title = this.textOf(link) || this.attribute(image, "alt");
    let cover = this.attribute(image, "data-original") || this.attribute(image, "data-src") || this.attribute(image, "src");
    let subtitle = this.textOf(item.querySelector(".comic-update .hl")) || this.textOf(item.querySelector(".comic-feature"));
    if (!id || !title || !cover) return null;
    return new Comic({ id: id, title: title, subTitle: subtitle, cover: this.absoluteUrl(cover), description: subtitle });
  }

  parseComics(document) {
    let comics = [];
    let seen = {};
    for (let item of document.querySelectorAll(".common-comic-item")) {
      let comic = this.parseComic(item);
      if (!comic || seen[comic.id]) continue;
      seen[comic.id] = true;
      comics.push(comic);
    }
    return comics;
  }

  maxPage(document, page) {
    let max = Number(page) || 1;
    for (let link of document.querySelectorAll("#Pagination a[href]")) {
      let match = this.attribute(link, "href").match(/\/page\/(\d+)(?:[/?#]|$)/);
      if (match) max = Math.max(max, Number(match[1]));
    }
    return max;
  }

  async loadList(path, page) {
    let res = await this.request(this.pageUrl(path, page));
    let document = new HtmlDocument(res.body);
    let result = { comics: this.parseComics(document), maxPage: this.maxPage(document, page) };
    document.dispose();
    return result;
  }

  explore = [
    {
      title: "香香漫画",
      type: "multiPartPage",
      load: async () => {
        let result = [];
        for (let section of [["最新更新", "/custom/update"], ["热门排行", "/custom/top"]]) {
          let page = await this.loadList(section[1], 1);
          if (page.comics.length) result.push({ title: section[0], comics: page.comics, viewMore: "category:" + section[0] + "@" + section[1] });
        }
        return result;
      },
    },
  ];

  category = {
    title: "香香漫画",
    parts: [
      { name: "漫画类型", type: "fixed", categories: ["全部", "国产漫画", "番木瓜漫画", "金桔漫画", "韩国漫画", "日本漫画"], itemType: "category", categoryParams: ["/category/", "/category/list/1", "/category/list/2", "/category/list/3", "/category/list/4", "/category/list/5"] },
      { name: "题材", type: "fixed", categories: ["全部", "神魔", "剧情", "未分类", "彩虹", "SM", "BL", "武侠", "漫改", "推理", "萝莉", "伦理", "运动", "总裁", "魔法", "新作", "游戏", "漫画", "合集", "多女主", "家庭", "吸血", "少年", "韩漫", "大女主", "日常", "格斗", "其它", "杂志", "忍者", "宠物", "复仇", "小说改编", "御姐", "机战", "历史", "社会", "日更", "虐恋", "少女", "异能", "奇幻", "非人类", "西方", "橘里橘气", "短篇", "黑白漫", "纯爱", "ABO", "单女主", "言情", "热血", "冒险", "科幻", "霸总", "玄幻", "校园", "修真", "搞笑", "穿越", "后宫", "耽美", "恋爱", "悬疑", "恐怖", "战争", "动作", "同人", "竞技", "励志", "架空", "灵异", "百合", "古风", "生活", "真人", "都市"], itemType: "category", categoryParams: ["/category/", "/category/tags/70", "/category/tags/79", "/category/tags/78", "/category/tags/77", "/category/tags/76", "/category/tags/75", "/category/tags/74", "/category/tags/73", "/category/tags/72", "/category/tags/71", "/category/tags/80", "/category/tags/69", "/category/tags/68", "/category/tags/67", "/category/tags/66", "/category/tags/65", "/category/tags/64", "/category/tags/63", "/category/tags/62", "/category/tags/61", "/category/tags/89", "/category/tags/98", "/category/tags/97", "/category/tags/96", "/category/tags/95", "/category/tags/94", "/category/tags/93", "/category/tags/92", "/category/tags/91", "/category/tags/90", "/category/tags/60", "/category/tags/88", "/category/tags/87", "/category/tags/86", "/category/tags/85", "/category/tags/84", "/category/tags/83", "/category/tags/82", "/category/tags/81", "/category/tags/59", "/category/tags/58", "/category/tags/57", "/category/tags/56", "/category/tags/55", "/category/tags/54", "/category/tags/53", "/category/tags/52", "/category/tags/50", "/category/tags/49", "/category/tags/48", "/category/tags/6", "/category/tags/7", "/category/tags/8", "/category/tags/9", "/category/tags/10", "/category/tags/11", "/category/tags/12", "/category/tags/13", "/category/tags/14", "/category/tags/15", "/category/tags/16", "/category/tags/17", "/category/tags/18", "/category/tags/19", "/category/tags/20", "/category/tags/21", "/category/tags/22", "/category/tags/23", "/category/tags/24", "/category/tags/25", "/category/tags/26", "/category/tags/27", "/category/tags/28", "/category/tags/29", "/category/tags/30", "/category/tags/31"] },
      { name: "版式", type: "fixed", categories: ["全部", "故事漫画", "轻小说", "四格", "绘本", "单幅", "条漫"], itemType: "category", categoryParams: ["/category/", "/category/theme/32", "/category/theme/33", "/category/theme/34", "/category/theme/35", "/category/theme/36", "/category/theme/37"] },
      { name: "品质", type: "fixed", categories: ["全部", "签约", "精品", "热门", "新手"], itemType: "category", categoryParams: ["/category/", "/category/quality/38", "/category/quality/39", "/category/quality/40", "/category/quality/41"] },
      { name: "地区", type: "fixed", categories: ["全部", "内地", "港台", "韩国", "日本"], itemType: "category", categoryParams: ["/category/", "/category/city/42", "/category/city/43", "/category/city/44", "/category/city/45"] },
      { name: "版权", type: "fixed", categories: ["全部", "首发", "独家"], itemType: "category", categoryParams: ["/category/", "/category/copyright/46", "/category/copyright/47"] },
      { name: "付费", type: "fixed", categories: ["全部", "免费", "付费", "VIP"], itemType: "category", categoryParams: ["/category/", "/category/pay/1", "/category/pay/2", "/category/pay/3"] },
      { name: "进度", type: "fixed", categories: ["全部", "连载", "完结"], itemType: "category", categoryParams: ["/category/", "/category/finish/1", "/category/finish/2"] },
    ],
    enableRankingPage: false,
  };

  categoryComics = {
    load: async (category, param, options, page) => {
      let path = String(param || "/category/");
      if (path.indexOf("/category/") === 0) {
        let status = String(options && options[0] || "all").split("-")[0];
        let order = String(options && options[1] || "hits").split("-")[0];
        if (status !== "all") path += "/finish/" + status;
        if (order !== "hits") path += "/order/" + order;
      }
      return this.loadList(path, page);
    },
    optionList: [
      { label: "进度", options: ["all-全部", "1-连载", "2-完结"] },
      { label: "排序", options: ["hits-热门人气", "addtime-更新时间"] },
    ],
  };

  search = {
    load: async (keyword, options, page) => {
      let value = String(keyword || "").trim();
      let path = "/search?key=" + encodeURIComponent(value);
      return this.loadList(path, 1);
    },
    optionList: [],
  };

  comic = {
    loadInfo: async (id) => {
      let res = await this.request(id);
      let document = new HtmlDocument(res.body);
      let title = this.textOf(document.querySelector(".j-comic-title"));
      let coverNode = document.querySelector(".de-info__cover img");
      let cover = this.attribute(coverNode, "data-original") || this.attribute(coverNode, "data-src") || this.attribute(coverNode, "src");
      let author = this.textOf(document.querySelector(".comic-author .name"));
      let description = this.textOf(document.querySelector(".comic-intro .intro-total")) || this.textOf(document.querySelector(".comic-intro .intro"));
      let status = this.textOf(document.querySelector(".de-chapter__title span"));
      let latest = this.textOf(document.querySelector(".de-chapter__title .update-time"));
      let categories = [];
      for (let node of document.querySelectorAll(".comic-status .text")) {
        let value = this.textOf(node);
        let match = value.match(/^题材\s*[：:]\s*(.+)$/);
        if (match) categories.push(...match[1].split(/[、，,\s]+/).filter(Boolean));
      }
      let chapters = [];
      let seen = {};
      for (let node of document.querySelectorAll(".chapter__list a.j-chapter-link[href]")) {
        let chapterId = this.attribute(node, "href");
        let chapterTitle = this.textOf(node);
        if (!chapterId || !chapterTitle || seen[chapterId]) continue;
        seen[chapterId] = true;
        chapters.push({ id: chapterId, title: chapterTitle });
      }
      chapters.reverse();
      let chapterMap = new Map();
      for (let chapter of chapters) chapterMap.set(chapter.id, chapter.title);
      let tags = { 作者: author ? [author] : [], 分类: [...new Set(categories)] };
      if (status) tags["状态"] = [status];
      if (latest) tags["最新章节"] = [latest];
      let result = new ComicDetails({
        title: title || "香香漫画",
        subTitle: author,
        cover: this.absoluteUrl(cover),
        description: description,
        tags: tags,
        chapters: chapterMap,
        url: this.absoluteUrl(id),
      });
      document.dispose();
      return result;
    },

    loadEp: async (comicId, epId) => {
      let res = await this.request(epId);
      let document = new HtmlDocument(res.body);
      let images = [];
      for (let node of document.querySelectorAll("img.lazy-read")) {
        let url = this.attribute(node, "data-original") || this.attribute(node, "data-src") || this.attribute(node, "src");
        if (url && url.indexOf("lazyload_img.png") < 0) images.push(this.absoluteUrl(url));
      }
      document.dispose();
      if (images.length === 0) throw "本章节未找到漫画图片";
      return { images: images };
    },

    onImageLoad: (url, comicId, epId) => ({ headers: { Referer: epId ? this.absoluteUrl(epId) : this.baseUrl + "/" } }),
    onThumbnailLoad: () => ({ headers: this.headers }),
  };
}
