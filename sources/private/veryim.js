/** @type {import('../_venera_.js')} */
class PrivateVeryim extends ComicSource {
  name = "非常爱漫（18+）";
  key = "private_veryim";
  version = "1.0.0";
  minAppVersion = "1.0.0";
  url = "https://cdn.jsdelivr.net/gh/Taototo/venera-comic-sources@main/sources/private/veryim.js?v=1.0.0";

  baseUrl = "https://www.veryim.com";

  get headers() {
    return {
      "User-Agent":
        "Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36",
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
    if (res.status !== 200) throw "非常爱漫请求失败: " + res.status;
    return res;
  }

  pagePath(path, page) {
    let current = Number(page) || 1;
    if (current <= 1) return path;
    if (path.indexOf("?") >= 0) {
      return path + "&page=" + current;
    }
    return path.replace(/\/+$/, "") + "/" + current + ".html";
  }

  parseComics(document) {
    let comics = [];
    let seen = {};
    for (let item of document.querySelectorAll(".col-sm-index")) {
      let link = item.querySelector("a[href*='/manhua/']");
      let image = item.querySelector("img");
      if (!link || !image) continue;
      let id = this.attribute(link, "href");
      let title =
        this.attribute(link, "title") ||
        this.attribute(image, "alt") ||
        this.textOf(link);
      let cover = this.attribute(image, "src") || this.attribute(image, "data-src");
      let subtitle = this.textOf(item.querySelector(".ph12"));
      if (!id || !title || !cover || seen[id]) continue;
      seen[id] = true;
      comics.push(
        new Comic({
          id: id,
          title: title,
          subTitle: subtitle,
          cover: this.absoluteUrl(cover),
          description: subtitle,
        })
      );
    }
    return comics;
  }

  parsePage(document, page) {
    let maxPage = Number(page) || 1;
    for (let link of document.querySelectorAll("ul.pager a[href]")) {
      let href = this.attribute(link, "href");
      let match = href.match(/(?:^|\/)(\d+)\.html(?:[?#]|$)/i);
      if (match) maxPage = Math.max(maxPage, parseInt(match[1], 10));
      else if (/下一页|下页/.test(this.textOf(link))) {
        maxPage = Math.max(maxPage, (Number(page) || 1) + 1);
      }
    }
    return maxPage;
  }

  async loadList(path, page) {
    let res = await this.request(this.pagePath(path, page));
    let document = new HtmlDocument(res.body);
    let result = {
      comics: this.parseComics(document),
      maxPage: this.parsePage(document, page),
    };
    document.dispose();
    return result;
  }

  explore = [
    {
      title: "非常爱漫",
      type: "multiPartPage",
      load: async () => {
        let sections = [
          ["近期更新", "/update/"],
          ["阅读排行", "/rank/"],
          ["漫画分类", "/list/"],
        ];
        let result = [];
        for (let section of sections) {
          let page = await this.loadList(section[1], 1);
          if (page.comics.length > 0) {
            result.push({
              title: section[0],
              comics: page.comics,
              viewMore: "category:" + section[0] + "@" + section[1],
            });
          }
        }
        return result;
      },
    },
  ];

  category = {
    title: "非常爱漫",
    parts: [
      {
        name: "分类",
        type: "fixed",
        categories: [
          "全部",
          "JJ韩漫",
          "韩单",
          "国漫",
          "韩国",
          "热血",
          "格斗",
          "搞笑",
          "耽美",
          "少女",
          "冒险",
          "魔幻",
          "校园",
          "百合",
        ],
        itemType: "category",
        categoryParams: [
          "/list/",
          "/list/JJ/",
          "/list/handan/",
          "/list/guoman/",
          "/list/hanguo/",
          "/list/rexue/",
          "/list/gedou/",
          "/list/gaoxiao/",
          "/list/danmei/",
          "/list/shaonv/",
          "/list/maoxian/",
          "/list/mohuan/",
          "/list/xiaoyuan/",
          "/list/baihe/",
        ],
      },
      {
        name: "进度",
        type: "fixed",
        categories: ["全部", "连载", "完结"],
        itemType: "category",
        categoryParams: ["/list/", "/list/lianzai/", "/list/wanjie/"],
      },
    ],
    enableRankingPage: false,
  };

  categoryComics = {
    load: async (category, param, options, page) => {
      let path = String(param || "/list/");
      if (path.indexOf("/") !== 0) path = "/list/" + path;
      return this.loadList(path, page);
    },
    optionList: [],
  };

  search = {
    load: async (keyword, options, page) => {
      let query = "key=" + encodeURIComponent(String(keyword || "").trim());
      if (Number(page) > 1) query += "&page=" + Number(page);
      let res = await this.request("/statics/search.aspx?" + query);
      let document = new HtmlDocument(res.body);
      let result = {
        comics: this.parseComics(document),
        maxPage: this.parsePage(document, page),
      };
      document.dispose();
      return result;
    },
    optionList: [],
  };

  comic = {
    loadInfo: async (id) => {
      let url = this.absoluteUrl(id);
      let res = await this.request(id);
      let document = new HtmlDocument(res.body);
      let title = this.textOf(document.querySelector(".info2 h1"));
      let coverNode = document.querySelector(".info1 img");
      let cover = this.attribute(coverNode, "src");
      let author = "";
      let updateTime = "";
      let status = "";
      let categories = [];
      for (let node of document.querySelectorAll(".info3 p")) {
        let value = this.textOf(node);
        if (value.indexOf("漫画类别") >= 0) {
          for (let link of node.querySelectorAll("a[href]")) {
            let tag = this.textOf(link);
            if (tag && categories.indexOf(tag) < 0) categories.push(tag);
          }
          let statusMatch = value.match(/漫画状态\s*[：:]\s*([^/]+)/);
          if (statusMatch) status = statusMatch[1].trim();
        } else if (value.indexOf("最后更新") >= 0) {
          updateTime = value.replace(/^.*?最后更新\s*[：:]\s*/, "").trim();
        }
      }
      let authorLink = document.querySelector(".info2 a[href*='author']");
      author = this.textOf(authorLink);
      let description = "";
      let descriptionNode = document.querySelector('meta[name="description"]');
      description = this.attribute(descriptionNode, "content");

      let chapterEntries = [];
      let seen = {};
      for (let node of document.querySelectorAll(".list-charts a[href*='/manhua/']")) {
        let chapterId = this.attribute(node, "href");
        let chapterTitle = this.textOf(node);
        if (!chapterId || !chapterTitle || seen[chapterId]) continue;
        seen[chapterId] = true;
        let numberMatch = chapterTitle.match(/第\s*(\d+(?:\.\d+)?)/);
        chapterEntries.push({
          id: chapterId,
          title: chapterTitle,
          number: numberMatch ? Number(numberMatch[1]) : NaN,
          order: chapterEntries.length,
        });
      }
      chapterEntries.sort((a, b) => {
        if (Number.isFinite(a.number) && Number.isFinite(b.number) && a.number !== b.number) {
          return a.number - b.number;
        }
        return a.order - b.order;
      });
      let chapters = new Map();
      for (let chapter of chapterEntries) chapters.set(chapter.id, chapter.title);
      let tags = {
        作者: author ? [author] : [],
        分类: categories,
      };
      if (status) tags["状态"] = [status];
      if (updateTime) tags["更新时间"] = [updateTime];
      let details = new ComicDetails({
        title: title || "非常爱漫",
        subTitle: author,
        cover: this.absoluteUrl(cover),
        description: description,
        tags: tags,
        chapters: chapters,
        updateTime: updateTime,
        url: url,
      });
      document.dispose();
      return details;
    },

    loadEp: async (comicId, epId) => {
      let res = await this.request(epId || comicId);
      let match = res.body.match(
        /(?:chapter_images2\s*=\s*|["']chapter_images2["']\s*:\s*)["']([^"']+)["']/
      );
      let encoded = match ? match[1] : "";
      if (!encoded) throw "本章中没有图片数据";
      let decoded = Convert.decodeUtf8(Convert.decodeBase64(encoded));
      let images = String(decoded || "").match(/https?:\/\/[^$]+/g) || [];
      images = images.map((value) => value.trim());
      images = images.filter((value, index) => images.indexOf(value) === index);
      if (images.length === 0) throw "本章中未找到图片";
      return { images: images };
    },

    onImageLoad: (url, comicId, epId) => ({
      headers: Object.assign({}, this.headers, {
        Referer: epId ? this.absoluteUrl(epId) : this.baseUrl + "/",
      }),
    }),
    onThumbnailLoad: () => ({ headers: this.headers }),
    link: {
      domains: ["veryim.com", "www.veryim.com"],
      linkToId: (url) => {
        let match = String(url || "").match(
          /^(https?:\/\/[^/]+\/manhua\/\d+\/)/i
        );
        return match ? match[1] : null;
      },
    },
  };
}
