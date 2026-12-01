/** @type {import('../_venera_.js')} */
class PrivateHaokantxt extends ComicSource {
  name = "好看漫画";
  key = "private_haokantxt";
  version = "1.0.0";
  minAppVersion = "1.0.0";
  url = "https://raw.githubusercontent.com/Taototo/venera-comic-sources/main/sources/private/haokantxt.js?v=1.0.0";
  baseUrl = "https://www.haokantxt.com";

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
    if (res.status !== 200) throw "好看漫画请求失败: " + res.status;
    return res;
  }

  pageUrl(path, page) {
    let value = String(path || "/category/").replace(/\/+$/, "");
    let current = Number(page) || 1;
    return current > 1 ? value + "/page/" + current : value;
  }

  parseComic(item) {
    let link = item.querySelector("a.comic-cover[href]") || item.querySelector("h3 a[href]");
    let image = item.querySelector(".comic-cover img") || item.querySelector("img");
    let titleNode = item.querySelector(".comic-info h3") || item.querySelector("h3 a") || item.querySelector("h3");
    let id = this.attribute(link, "href");
    let title = this.textOf(titleNode) || this.attribute(link, "title") || this.attribute(image, "alt");
    let cover = this.attribute(image, "data-src") || this.attribute(image, "src");
    let subtitle = this.textOf(item.querySelector(".comic-desc")) || this.textOf(item.querySelector(".comic-author"));
    if (!id || !title || !cover) return null;
    return new Comic({
      id: id,
      title: title.replace(/^《|》$/g, ""),
      subTitle: subtitle,
      cover: this.absoluteUrl(cover),
      description: subtitle,
    });
  }

  parseComics(document) {
    let comics = [];
    let seen = {};
    for (let item of document.querySelectorAll(".comic-list .comic-item, .comic-list a.comic-item")) {
      let comic = this.parseComic(item);
      if (!comic || seen[comic.id]) continue;
      seen[comic.id] = true;
      comics.push(comic);
    }
    if (comics.length === 0) {
      for (let item of document.querySelectorAll(".comic-item")) {
        let comic = this.parseComic(item);
        if (!comic || seen[comic.id]) continue;
        seen[comic.id] = true;
        comics.push(comic);
      }
    }
    return comics;
  }

  maxPage(document, page) {
    let max = Number(page) || 1;
    let pageInfo = this.textOf(document.querySelector(".page-info"));
    let totalMatch = pageInfo.match(/共\s*(\d+)/);
    if (totalMatch) max = Math.max(max, Math.ceil(Number(totalMatch[1]) / 30));
    for (let link of document.querySelectorAll(".pagination a[href]")) {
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
      title: "好看漫画",
      type: "multiPartPage",
      load: async () => {
        let page = await this.loadList("/", 1);
        return page.comics.length
          ? [{ title: "首页推荐", comics: page.comics, viewMore: "category:全部漫画@/category/" }]
          : [];
      },
    },
  ];

  category = {
    title: "好看漫画",
    parts: [
      {
        name: "题材",
        type: "fixed",
        categories: ["全部", "热血", "冒险", "科幻", "霸总", "玄幻", "校园", "修真", "搞笑", "穿越", "后宫", "耽美", "恋爱", "悬疑", "恐怖", "战争", "动作", "同人", "竞技", "励志", "架空", "灵异", "百合", "古风", "生活", "真人", "都市", "日常", "神鬼", "幽默爆笑", "推理", "青春", "爆笑", "纯爱", "剧情", "逆袭", "少年", "奇幻冒险", "美食", "奇幻", "唯美", "治愈", "爱情", "TL", "搞笑喜剧", "合集", "短篇"],
        itemType: "category",
        categoryParams: ["/category/", "/category/tags/6", "/category/tags/7", "/category/tags/8", "/category/tags/9", "/category/tags/10", "/category/tags/11", "/category/tags/12", "/category/tags/13", "/category/tags/14", "/category/tags/15", "/category/tags/16", "/category/tags/17", "/category/tags/18", "/category/tags/19", "/category/tags/20", "/category/tags/21", "/category/tags/22", "/category/tags/23", "/category/tags/24", "/category/tags/25", "/category/tags/26", "/category/tags/27", "/category/tags/28", "/category/tags/29", "/category/tags/30", "/category/tags/31", "/category/tags/48", "/category/tags/49", "/category/tags/50", "/category/tags/51", "/category/tags/52", "/category/tags/53", "/category/tags/54", "/category/tags/55", "/category/tags/56", "/category/tags/57", "/category/tags/58", "/category/tags/59", "/category/tags/60", "/category/tags/61", "/category/tags/62", "/category/tags/63", "/category/tags/64", "/category/tags/65", "/category/tags/66", "/category/tags/67"],
      },
    ],
    enableRankingPage: false,
  };

  categoryComics = {
    load: async (category, param, options, page) => {
      let path = String(param || "/category/");
      if (path.indexOf("/") !== 0) path = "/category/tags/" + path;
      let status = String(options && options[0] || "all").split("-")[0];
      let order = String(options && options[1] || "hits").split("-")[0];
      if (status !== "all") path += "/finish/" + status;
      if (order !== "hits") path += "/order/" + order;
      return this.loadList(path, page);
    },
    optionList: [
      { label: "进度", options: ["all-全部", "1-连载中", "2-已完结"] },
      { label: "排序", options: ["hits-人气", "addtime-更新时间"] },
    ],
  };

  search = {
    load: async (keyword, options, page) => {
      let encoded = encodeURIComponent(String(keyword || "").trim());
      let path = "/search/" + encoded;
      if (Number(page) > 1) path += "/" + Number(page);
      return this.loadList(path, 1);
    },
    optionList: [],
  };

  comic = {
    loadInfo: async (id) => {
      let res = await this.request(id);
      let document = new HtmlDocument(res.body);
      let title = this.textOf(document.querySelector(".comic-meta-info h1")).replace(/^《|》$/g, "");
      let cover = this.attribute(document.querySelector(".comic-cover-large img"), "src");
      let description = this.attribute(document.querySelector('meta[name="description"]'), "content") || this.textOf(document.querySelector(".comic-quick-info"));
      let author = "";
      for (let stat of document.querySelectorAll(".comic-stats .stat-item")) {
        let value = this.textOf(stat);
        if (value.indexOf("作者：") === 0) author = value.substring(3).trim();
      }
      let tags = [];
      let status = "";
      for (let node of document.querySelectorAll(".comic-tags .tag")) {
        let value = this.textOf(node);
        if (/^(连载|连载中|已完结|完结)$/.test(value)) status = value;
        else tags.push(...value.split(/[\s、，]+/).filter(Boolean));
      }
      let chapters = new Map();
      for (let node of document.querySelectorAll("#chapter-list .chapter-item a[href]")) {
        let chapterId = this.attribute(node, "href");
        let chapterTitle = this.textOf(node);
        if (chapterId && chapterTitle) chapters.set(chapterId, chapterTitle);
      }
      let result = new ComicDetails({
        title: title || "好看漫画",
        subTitle: author,
        cover: this.absoluteUrl(cover),
        description: description,
        tags: { 作者: author ? [author] : [], 分类: [...new Set(tags)], 状态: status ? [status] : [] },
        chapters: chapters,
        url: this.absoluteUrl(id),
      });
      document.dispose();
      return result;
    },

    loadEp: async (comicId, epId) => {
      let res = await this.request(epId);
      let document = new HtmlDocument(res.body);
      let images = [];
      for (let node of document.querySelectorAll(".comic-content img")) {
        let url = this.attribute(node, "data-src") || this.attribute(node, "src");
        if (url) images.push(this.absoluteUrl(url));
      }
      document.dispose();
      if (images.length === 0) throw "本章节未找到漫画图片";
      return { images: images };
    },

    onImageLoad: (url, comicId, epId) => ({
      headers: { Referer: epId ? this.absoluteUrl(epId) : this.baseUrl + "/" },
    }),
    onThumbnailLoad: () => ({ headers: this.headers }),
  };
}
