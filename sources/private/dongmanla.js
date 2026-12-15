/** @type {import('../_venera_.js')} */
class PrivateDongmanla extends ComicSource {
  name = "动漫啦";
  key = "private_dongmanla";
  version = "1.0.0";
  minAppVersion = "1.0.0";
  url = "https://raw.githubusercontent.com/Taototo/venera-comic-sources/main/sources/private/dongmanla.js?v=1.0.0";
  baseUrl = "https://www.dongman.la";

  get headers() {
    return {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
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
    if (res.status !== 200) throw "动漫啦请求失败: " + res.status;
    return res;
  }

  pageUrl(path, page) {
    let value = String(path || "/manhua/serial/");
    let current = Number(page) || 1;
    if (current <= 1) return value;
    return value.replace(/\/+$/, "") + "/" + current + ".html";
  }

  parseComic(item) {
    let link = this.attribute(item, "href").indexOf("/manhua/detail/") === 0
      ? item
      : item.querySelector("a[href*='/manhua/detail/']");
    let image = item.querySelector("img[data-cover]") || item.querySelector("img");
    if (!link || !image) return null;

    let titleNode = item.querySelector("h2 a[href*='/manhua/detail/']") ||
      item.querySelector("h3") ||
      link;
    let title = this.textOf(titleNode) ||
      this.attribute(link, "title") ||
      this.attribute(image, "alt").replace(/漫画封面.*$/, "");
    let cover = this.attribute(image, "data-src") ||
      this.attribute(image, "src");
    let subtitle = this.textOf(item.querySelector(".cover-status")) ||
      this.textOf(item.querySelector(".detail-meta a[href*='/manhua/chapter/']")) ||
      this.textOf(item.querySelector(".comic-card p"));

    if (!title || !cover) return null;
    return new Comic({
      id: this.attribute(link, "href"),
      title: title.replace(/漫画$/, ""),
      subTitle: subtitle,
      cover: this.absoluteUrl(cover),
      description: this.textOf(item.querySelector(".line-clamp-2")) || subtitle,
    });
  }

  parseComics(document, selector) {
    let comics = [];
    let seen = {};
    for (let item of document.querySelectorAll(selector || "a.comic-card, main ul.divide-y > li")) {
      let comic = this.parseComic(item);
      if (!comic || !comic.id || seen[comic.id]) continue;
      seen[comic.id] = true;
      comics.push(comic);
    }
    return comics;
  }

  parseMaxPage(document, page) {
    let maxPage = Number(page) || 1;
    for (let link of document.querySelectorAll("a[href]")) {
      let match = this.attribute(link, "href").match(/(?:^|\/)(\d+)\.html(?:[?#]|$)/);
      if (match) maxPage = Math.max(maxPage, Number(match[1]));
    }
    return maxPage;
  }

  async loadList(path, page) {
    let res = await this.request(this.pageUrl(path, page));
    let document = new HtmlDocument(res.body);
    let result = {
      comics: this.parseComics(document),
      maxPage: this.parseMaxPage(document, page),
    };
    document.dispose();
    return result;
  }

  explore = [
    {
      title: "动漫啦",
      type: "multiPartPage",
      load: async () => {
        let result = [];
        let latest = await this.loadList("/manhua/serial/", 1);
        if (latest.comics.length) {
          result.push({
            title: "最近更新",
            comics: latest.comics.slice(0, 12),
            viewMore: "category:连载中@/manhua/serial/",
          });
        }

        let res = await this.request("/");
        let document = new HtmlDocument(res.body);
        for (let section of document.querySelectorAll("section.library-section")) {
          let title = this.textOf(section.querySelector(".section-heading h2"));
          let moreNode = section.querySelector(".section-heading a[href]");
          let comics = this.parseComics(section, ".comic-card");
          if (title && comics.length) {
            result.push({
              title: title,
              comics: comics,
              viewMore: moreNode
                ? "category:" + title + "@" + this.attribute(moreNode, "href")
                : undefined,
            });
          }
        }
        document.dispose();
        return result;
      },
    },
  ];

  category = {
    title: "动漫啦",
    parts: [
      {
        name: "进度",
        type: "fixed",
        categories: ["连载中", "完结"],
        itemType: "category",
        categoryParams: ["/manhua/serial/", "/manhua/finish/"],
      },
      {
        name: "地区",
        type: "fixed",
        categories: ["日本", "港台", "欧美", "国产", "韩漫", "其他"],
        itemType: "category",
        categoryParams: [
          "/manhua/japan/",
          "/manhua/hongkongtaiwan/",
          "/manhua/oumei/",
          "/manhua/guochan/",
          "/manhua/hanguo/",
          "/manhua/other/",
        ],
      },
      {
        name: "题材",
        type: "fixed",
        categories: [
          "少年热血", "少女爱情", "武侠格斗", "科幻魔法", "侦探悬疑",
          "幽默搞笑", "恐怖灵异", "竞技体育", "耽美百合", "其他漫画",
        ],
        itemType: "category",
        categoryParams: [
          "/manhua/node/2/", "/manhua/node/3/", "/manhua/node/4/",
          "/manhua/node/8/", "/manhua/node/6/", "/manhua/node/7/",
          "/manhua/node/1/", "/manhua/node/5/", "/manhua/node/10/",
          "/manhua/node/9/",
        ],
      },
      {
        name: "字母",
        type: "fixed",
        categories: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z", "0-9"],
        itemType: "category",
        categoryParams: [
          "/manhua/letter/a/", "/manhua/letter/b/", "/manhua/letter/c/",
          "/manhua/letter/d/", "/manhua/letter/e/", "/manhua/letter/f/",
          "/manhua/letter/g/", "/manhua/letter/h/", "/manhua/letter/i/",
          "/manhua/letter/j/", "/manhua/letter/k/", "/manhua/letter/l/",
          "/manhua/letter/m/", "/manhua/letter/n/", "/manhua/letter/o/",
          "/manhua/letter/p/", "/manhua/letter/q/", "/manhua/letter/r/",
          "/manhua/letter/s/", "/manhua/letter/t/", "/manhua/letter/u/",
          "/manhua/letter/v/", "/manhua/letter/w/", "/manhua/letter/x/",
          "/manhua/letter/y/", "/manhua/letter/z/", "/manhua/letter/90/",
        ],
      },
    ],
    enableRankingPage: false,
  };

  categoryComics = {
    load: async (category, param, options, page) => {
      let path = String(param || "/manhua/serial/");
      if (path.indexOf("/") !== 0) path = "/manhua/" + path;
      return this.loadList(path, page);
    },
    optionList: [],
  };

  search = {
    load: async (keyword, options, page) => {
      let query = encodeURIComponent(String(keyword || "").trim());
      let path = "/manhua/so/" + query + "/";
      return this.loadList(path, page);
    },
    optionList: [],
  };

  comic = {
    loadInfo: async (id) => {
      let res = await this.request(id);
      let document = new HtmlDocument(res.body);
      let title = this.textOf(document.querySelector(".detail-summary h1"));
      let cover = this.attribute(document.querySelector(".detail-cover img"), "src");
      let description = this.textOf(document.querySelector(".detail-description [itemprop='description']"));
      let facts = document.querySelectorAll(".detail-facts");
      let status = "";
      if (facts.length) status = this.textOf(facts[0].querySelector(".status-pill"));
      let author = "";
      let updateTime = "";
      let categories = [];
      for (let node of document.querySelectorAll(".detail-meta")) {
        let value = this.textOf(node);
        if (value.indexOf("作者：") === 0) author = value.substring(3).trim();
        if (value.indexOf("题材：") === 0) {
          categories = node.querySelectorAll("a").map((item) => this.textOf(item));
        }
        let updateMatch = value.match(/更新于\s*(\d{4}-\d{2}-\d{2})/);
        if (updateMatch) updateTime = updateMatch[1];
      }

      let chapters = [];
      for (let node of document.querySelectorAll("#chapterList a[href*='/manhua/chapter/']")) {
        let chapterId = this.attribute(node, "href");
        let chapterTitle = this.textOf(node);
        if (chapterId && chapterTitle) chapters.push({ id: chapterId, title: chapterTitle });
      }
      chapters.reverse();
      let chapterMap = new Map();
      for (let chapter of chapters) chapterMap.set(chapter.id, chapter.title);

      let tags = {
        作者: author ? [author] : [],
        分类: categories.filter(Boolean),
      };
      if (status) tags["状态"] = [status];
      if (updateTime) tags["更新时间"] = [updateTime];
      let result = new ComicDetails({
        title: title || "动漫啦",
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
      let chapterPath = String(epId || "");
      if (!chapterPath) throw "章节地址为空";
      chapterPath = chapterPath.replace(/\/+$/, "") + "/all.html";
      let res = await this.request(chapterPath);
      let document = new HtmlDocument(res.body);
      let images = [];
      for (let node of document.querySelectorAll("main[data-reading] img.reader-img")) {
        let image = this.attribute(node, "data-src") || this.attribute(node, "src");
        if (image) images.push(this.absoluteUrl(image));
      }
      document.dispose();
      if (images.length === 0) throw "本章节未找到漫画图片";
      return { images: images };
    },

    onImageLoad: (url, comicId, epId) => ({
      headers: {
        Referer: epId ? this.absoluteUrl(String(epId).replace(/\/+$/, "") + "/all.html") : this.baseUrl + "/",
      },
    }),
    onThumbnailLoad: () => ({ headers: this.headers }),
  };
}
