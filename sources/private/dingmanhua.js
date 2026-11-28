/** @type {import('../_venera_.js')} */
class PrivateDingmanhua extends ComicSource {
  name = "顶漫画";
  key = "private_dingmanhua";
  version = "1.0.0";
  minAppVersion = "1.0.0";
  url = "https://cdn.jsdelivr.net/gh/Taototo/venera-comic-sources@main/sources/private/dingmanhua.js?v=1.0.0";
  baseUrl = "https://www.dingmanhua.com";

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
    if (res.status !== 200) throw "顶漫画请求失败: " + res.status;
    return res;
  }

  tagOptions = [
    "0-全部", "1-悬疑", "2-欢乐", "3-搞笑", "4-玄幻", "5-冒险", "6-爱情",
    "7-百合", "8-推理", "9-热血", "10-异界", "11-轻改", "12-奇幻",
    "13-校园", "14-妹控", "15-生活", "16-竞技", "17-同人", "18-伪娘",
    "19-东方", "20-美食", "21-格斗", "22-战争", "23-舰娘", "24-治愈",
    "25-魔幻", "26-职场", "27-性转", "28-萌系", "29-后宫", "30-节操",
    "31-魔法", "32-科幻", "33-穿越", "34-仙侠", "35-都市", "36-异能",
    "37-网游", "38-短篇", "39-女主", "40-恐怖", "41-重生", "42-日常",
    "43-侦探", "44-言情", "45-生存", "46-武侠", "47-系统", "48-励志",
    "49-末世", "50-转生", "51-长篇", "52-修仙", "53-末日", "54-灵异",
    "55-游戏", "56-爱倩", "57-销毁", "58-病娇", "59-音乐", "60-爆笑",
    "61-机战", "62-复仇", "63-舞蹈", "64-战斗", "65-逆袭", "66-历史",
    "67-恋爱", "68-养成", "69-四格", "70-宫廷", "71-诡异", "72-惊悚",
    "73-耽美", "74-彩色", "75-其他", "76-TL", "77-宅系", "78-FATE",
    "79-C103", "80-C105", "81-歡樂向", "82-愛情", "83-冒險", "84-神鬼",
    "85-轻小说", "86-格鬥", "87-後宮", "88-C106", "89-C107", "90-穿越",
    "91-性转换", "92-AA", "93-C108", "94-古风",
  ];

  withPage(path, page) {
    let current = Number(page) || 1;
    if (current <= 1) return path;
    return path + (path.indexOf("?") >= 0 ? "&" : "?") + "page=" + current;
  }

  optionValue(value, fallback) {
    let result = String(value || "");
    let separator = result.indexOf("-");
    if (separator >= 0) result = result.substring(0, separator);
    return result || fallback;
  }

  parseComics(document) {
    let comics = [];
    let seen = {};
    let items = [];
    for (let selector of [
      "article.manga-card",
      "div.manga-card",
      "a.update-item",
      "a.rank-card",
      "a.all-rank-row",
    ]) {
      for (let item of document.querySelectorAll(selector)) items.push(item);
    }
    for (let item of items) {
      let link = this.attribute(item, "href").indexOf("/comic/") >= 0
        ? item
        : item.querySelector("a[href*='/comic/']");
      let image = item.querySelector("img");
      if (!link) continue;
      if (!image) image = link.querySelector("img");
      if (!image) continue;
      let id = this.attribute(link, "href");
      let title =
        this.textOf(item.querySelector(".manga-title")) ||
        this.textOf(item.querySelector(".update-copy strong")) ||
        this.textOf(item.querySelector(".all-rank-work strong")) ||
        this.textOf(item.querySelector("strong")) ||
        this.attribute(image, "alt");
      let cover =
        this.attribute(image, "data-src") ||
        this.attribute(image, "src");
      let subtitle =
        this.textOf(item.querySelector(".chapter-badge")) ||
        this.textOf(item.querySelector(".update-time"));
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

  parsePageCount(document, page) {
    let maxPage = Number(page) || 1;
    for (let link of document.querySelectorAll("a[href*='page=']")) {
      let match = this.attribute(link, "href").match(/[?&]page=(\d+)/);
      if (match) maxPage = Math.max(maxPage, Number(match[1]));
    }
    return maxPage;
  }

  async loadList(path, page) {
    let res = await this.request(this.withPage(path, page));
    let document = new HtmlDocument(res.body);
    let result = {
      comics: this.parseComics(document),
      maxPage: this.parsePageCount(document, page),
    };
    document.dispose();
    return result;
  }

  explore = [
    {
      title: "顶漫画",
      type: "multiPartPage",
      load: async () => {
        let sections = [
          ["最近更新", "/new"],
          ["漫画排行", "/hot"],
          ["分类推荐", "/sort?category=0&tag=12"],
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
    title: "顶漫画",
    parts: [
      {
        name: "题材",
        type: "fixed",
        categories: this.tagOptions.map((value) => value.substring(value.indexOf("-") + 1)),
        itemType: "category",
        categoryParams: this.tagOptions.map(
          (value) => "tag:" + value.substring(0, value.indexOf("-"))
        ),
      },
    ],
    enableRankingPage: false,
  };

  categoryComics = {
    load: async (category, param, options, page) => {
      let value = String(param || "tag:0");
      if (value.indexOf("/") === 0) return this.loadList(value, page);
      let parts = value.split(":");
      let tag = parts[0] === "tag" ? parts[1] : "0";
      let mangaCategory = this.optionValue(options && options[0], "0");
      let path =
        "/sort?category=" +
        encodeURIComponent(mangaCategory) +
        "&tag=" +
        encodeURIComponent(tag || "0");
      return this.loadList(path, page);
    },
    optionList: [
      {
        label: "分类",
        options: [
          "0-全部",
          "1-日本漫画",
          "3-大陆漫画",
          "4-韩国漫画",
          "14-港台漫画",
          "15-漫画",
        ],
      },
    ],
  };

  search = {
    load: async (keyword, options, page) => {
      let path = "/search?query=" + encodeURIComponent(String(keyword || "").trim());
      return this.loadList(path, page);
    },
    optionList: [],
  };

  comic = {
    loadInfo: async (id) => {
      let url = this.absoluteUrl(id);
      let res = await this.request(id);
      let document = new HtmlDocument(res.body);
      let title = this.textOf(document.querySelector(".manga-info h1.manga-title"));
      let coverNode = document.querySelector(".manga-cover img");
      let cover = this.attribute(coverNode, "src") || this.attribute(coverNode, "data-src");
      let author = this.textOf(document.querySelector(".meta-author .meta-value"));
      let status = this.textOf(document.querySelector(".meta-status"));
      status = status.replace(/^状态\s*[：:]\s*/, "");
      let updateTime = this.textOf(document.querySelector(".meta-updated .meta-value"));
      let description = this.textOf(document.querySelector("#mangaDescription"));
      let tags = [];
      for (let node of document.querySelectorAll(".manga-tags a")) {
        let value = this.textOf(node);
        if (value && tags.indexOf(value) < 0) tags.push(value);
      }

      let chapterEntries = [];
      let seen = {};
      for (let node of document.querySelectorAll("#chaptersGrid a[href*='/chapter/']")) {
        let chapterId = this.attribute(node, "href");
        let chapterTitle = this.textOf(node.querySelector(".chapter-title")) || this.textOf(node);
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
      let detailTags = { 作者: author ? [author] : [], 分类: tags };
      if (status) detailTags["状态"] = [status];
      if (updateTime) detailTags["更新时间"] = [updateTime];
      let details = new ComicDetails({
        title: title || "顶漫画",
        subTitle: author,
        cover: this.absoluteUrl(cover),
        description: description,
        tags: detailTags,
        chapters: chapters,
        updateTime: updateTime,
        url: url,
      });
      document.dispose();
      return details;
    },

    loadEp: async (comicId, epId) => {
      let url = this.absoluteUrl(epId || comicId);
      let res = await this.request(epId || comicId);
      let imageCount = res.body.match(/var\s+num\s*=\s*eval\(\s*["'](\d+)["']\s*\)/);
      let imageBase = res.body.match(/var\s+pasd\s*=\s*["']([^"']+)["']/);
      let images = [];
      if (imageCount && imageBase) {
        let count = Math.min(Number(imageCount[1]), 500);
        for (let index = 1; index <= count; index++) {
          images.push(imageBase[1] + index + ".webp");
        }
      } else {
        for (let node of res.body.matchAll(/data-src=["']([^"']+\.(?:jpe?g|png|webp)(?:\?[^"']*)?)["']/gi)) {
          let image = this.absoluteUrl(node[1]);
          if (image && images.indexOf(image) < 0) images.push(image);
        }
      }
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
      domains: ["dingmanhua.com", "www.dingmanhua.com"],
      linkToId: (url) => {
        let match = String(url || "").match(
          /^(https?:\/\/[^/]+\/comic\/\d+\.html)/i
        );
        return match ? match[1] : null;
      },
    },
  };
}
