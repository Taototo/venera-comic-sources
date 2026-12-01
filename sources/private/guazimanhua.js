/** @type {import('../_venera_.js')} */
class PrivateGuazimanhua extends ComicSource {
  name = "瓜子漫画";
  key = "private_guazimanhua";
  version = "1.0.0";
  minAppVersion = "1.0.0";
  url = "https://raw.githubusercontent.com/Taototo/venera-comic-sources/main/sources/private/guazimanhua.js?v=1.0.0";
  baseUrl = "https://www.guazimanhua.com";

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
    if (res.status !== 200) throw "瓜子漫画请求失败: " + res.status;
    return res;
  }

  withPage(path, page) {
    let value = String(path || "/category.php");
    let current = Number(page) || 1;
    if (current <= 1) return value;
    return value + (value.indexOf("?") >= 0 ? "&" : "?") + "page=" + current;
  }

  parseComic(item) {
    let link = item.querySelector("a[href*='/comic.php?id=']");
    let image = item.querySelector("img.cover") || item.querySelector("img");
    let titleNode = item.querySelector("h3 a") || link;
    let id = this.attribute(link, "href");
    let title = this.textOf(titleNode) || this.attribute(titleNode, "title") || this.attribute(image, "alt").replace(/漫画封面.*$/, "");
    let cover = this.attribute(image, "data-src") || this.attribute(image, "src");
    let subtitle = this.textOf(item.querySelector(".meta")) || this.textOf(item.querySelector(".mobile-comic-meta")) || this.textOf(item.querySelector(".mobile-latest-card"));
    if (!id || !title || !cover) return null;
    return new Comic({ id: id, title: title, subTitle: subtitle, cover: this.absoluteUrl(cover), description: subtitle });
  }

  parseComics(document, selector) {
    let comics = [];
    let seen = {};
    for (let item of document.querySelectorAll(selector || "article.card, article.comic-card, article.mobile-comic-card, article.mobile-update-card")) {
      let comic = this.parseComic(item);
      if (!comic || seen[comic.id]) continue;
      seen[comic.id] = true;
      comics.push(comic);
    }
    return comics;
  }

  maxPage(document, page) {
    let max = Number(page) || 1;
    for (let link of document.querySelectorAll("a[href*='page=']")) {
      let match = this.attribute(link, "href").match(/[?&]page=(\d+)/);
      if (match) max = Math.max(max, Number(match[1]));
    }
    return max;
  }

  async loadList(path, page) {
    let res = await this.request(this.withPage(path, page));
    let document = new HtmlDocument(res.body);
    let result = { comics: this.parseComics(document), maxPage: this.maxPage(document, page) };
    document.dispose();
    return result;
  }

  explore = [
    {
      title: "瓜子漫画",
      type: "multiPartPage",
      load: async () => {
        let res = await this.request("/");
        let document = new HtmlDocument(res.body);
        let hot = this.parseComics(document, "#hot article.comic-card");
        let latest = this.parseComics(document, "#latest article.mobile-comic-card");
        document.dispose();
        let result = [];
        if (hot.length) result.push({ title: "今日热门", comics: hot, viewMore: "category:今日热门@/category.php?sort=daily" });
        if (latest.length) result.push({ title: "最近更新", comics: latest, viewMore: "category:最近更新@/update.php?date=all" });
        return result;
      },
    },
  ];

  category = {
    title: "瓜子漫画",
    parts: [
      {
        name: "题材",
        type: "fixed",
        categories: ["全部", "耽美", "恋爱", "校园", "霸总", "都市", "穿越", "古风", "玄幻", "奇幻", "科幻", "灵异", "动作", "悬疑", "冒险", "搞笑", "热血", "恐怖", "系统", "逆袭", "脑洞", "复仇", "真人", "其它"],
        itemType: "category",
        categoryParams: ["0", "41", "9", "29", "5", "42", "8", "23", "25", "31", "22", "21", "54", "11", "30", "15", "13", "14", "148", "97", "55", "61", "17", "27"],
      },
    ],
    enableRankingPage: false,
  };

  categoryComics = {
    load: async (category, param, options, page) => {
      let path = String(param || "0");
      if (path.indexOf("/category.php") === 0 || path.indexOf("/update.php") === 0) {
        return this.loadList(path, page);
      }
      let query = [];
      if (path && path !== "0" && path !== "全部") query.push("cid=" + encodeURIComponent(path));
      let values = options || [];
      let city = String(values[0] || "all").split("-")[0];
      let audience = String(values[1] || "all").split("-")[0];
      let status = String(values[2] || "all").split("-")[0];
      let sort = String(values[3] || "all").split("-")[0];
      if (city !== "all") query.push("city=" + encodeURIComponent(city));
      if (audience !== "all") query.push("audience=" + encodeURIComponent(audience));
      if (status !== "all") query.push("is_end=" + encodeURIComponent(status));
      if (sort !== "all") query.push("sort=" + encodeURIComponent(sort));
      return this.loadList("/category.php" + (query.length ? "?" + query.join("&") : ""), page);
    },
    optionList: [
      { label: "地区", options: ["all-全部", "42-大陆", "43-欧美", "77-港台", "78-日韩", "338-国漫"] },
      { label: "受众", options: ["all-全部", "1-男频", "2-女频"] },
      { label: "进度", options: ["all-全部", "2-连载中", "1-已完结"] },
      { label: "排序", options: ["all-默认", "daily-今日热门", "hits-人气", "update-更新", "score-评分"] },
    ],
  };

  search = {
    load: async (keyword, options, page) => {
      let query = "keyword=" + encodeURIComponent(String(keyword || "").trim());
      return this.loadList("/category.php?" + query, page);
    },
    optionList: [],
  };

  comic = {
    loadInfo: async (id) => {
      let res = await this.request(id);
      let document = new HtmlDocument(res.body);
      let title = this.textOf(document.querySelector(".mobile-comic-title"));
      let cover = this.attribute(document.querySelector(".mobile-comic-cover"), "src");
      let description = this.textOf(document.querySelector(".mobile-comic-desc"));
      let statusText = this.textOf(document.querySelector(".mobile-comic-meta"));
      let status = statusText.match(/^(连载|连载中|完结|已完结)/);
      let latestText = this.textOf(document.querySelector(".mobile-comic-latest .mobile-section-head span"));
      let updateTime = latestText.replace(/\s*更新$/, "");
      let author = "";
      for (let node of document.querySelectorAll(".mobile-comic-tags")) {
        let value = this.textOf(node);
        if (value.indexOf("作者：") === 0) author = value.substring(3).trim();
      }
      let chapters = [];
      let seen = {};
      for (let node of document.querySelectorAll("[data-mobile-chapter-list] a[href*='chapter.php?id=']")) {
        let chapterId = this.attribute(node, "href");
        let chapterTitle = this.textOf(node).replace(/\s*阅读\s*$/, "");
        if (!chapterId || !chapterTitle || seen[chapterId]) continue;
        seen[chapterId] = true;
        chapters.push({ id: chapterId, title: chapterTitle });
      }
      chapters.reverse();
      let chapterMap = new Map();
      for (let chapter of chapters) chapterMap.set(chapter.id, chapter.title);
      let tags = { 作者: author ? [author] : [], 分类: [] };
      if (status) tags["状态"] = [status[1]];
      if (updateTime) tags["更新时间"] = [updateTime];
      let result = new ComicDetails({
        title: title || "瓜子漫画",
        subTitle: author,
        cover: this.absoluteUrl(cover),
        description: description,
        tags: tags,
        chapters: chapterMap,
        updateTime: updateTime,
        url: this.absoluteUrl(id),
      });
      document.dispose();
      return result;
    },

    loadEp: async (comicId, epId) => {
      let res = await this.request(epId);
      let document = new HtmlDocument(res.body);
      let images = [];
      for (let node of document.querySelectorAll("img.reading-image")) {
        let url = this.attribute(node, "data-src") || this.attribute(node, "src");
        if (url) images.push(this.absoluteUrl(url));
      }
      document.dispose();
      if (images.length === 0) throw "本章节未找到漫画图片";
      return { images: images };
    },

    onThumbnailLoad: () => ({ headers: this.headers }),
  };
}
