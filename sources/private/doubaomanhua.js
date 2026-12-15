/** @type {import('../_venera_.js')} */
class PrivateDoubaomanhua extends ComicSource {
  name = "豆包漫画";
  key = "private_doubaomanhua";
  version = "1.0.0";
  minAppVersion = "1.0.0";
  url = "https://cdn.jsdelivr.net/gh/Taototo/venera-comic-sources@main/sources/private/doubaomanhua.js?v=1.0.0";
  baseUrl = "https://www.doubaomanhua.com";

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
    if (res.status !== 200) throw "豆包漫画请求失败: " + res.status;
    return res;
  }

  pageUrl(path, page) {
    let value = String(path || "/");
    let current = Number(page) || 1;
    if (current <= 1) return value;
    if (value.indexOf("?") >= 0) return value + "&page=" + current;
    return value.replace(/\/+$/, "") + "/page/" + current;
  }

  parseComic(item) {
    let link = item.querySelector("a[href*='/detail/']");
    let image = item.querySelector(".img-wrapper-pic") ||
      item.querySelector(".ranking-item-cover .img-wrapper") ||
      item.querySelector("img.lazy") ||
      item.querySelector("img");
    let titleNode = item.querySelector(".name h3 a") ||
      item.querySelector(".ranking-item-info h4") ||
      link;
    let id = this.attribute(link, "href");
    let title = this.textOf(titleNode) ||
      this.attribute(link, "title") ||
      this.attribute(image, "alt");
    let cover = this.attribute(image, "data-original") ||
      this.attribute(image, "data-background") ||
      this.attribute(image, "src");
    let subtitle = this.textOf(item.querySelector(".item-status")) ||
      this.textOf(item.querySelector(".ranking-item-info p"));

    if (!id || !title || !cover) return null;
    return new Comic({
      id: id,
      title: title,
      subTitle: subtitle,
      cover: this.absoluteUrl(cover),
      description: subtitle,
    });
  }

  parseComics(document, selector) {
    let comics = [];
    let seen = {};
    for (let item of document.querySelectorAll(selector)) {
      let comic = this.parseComic(item);
      if (!comic || seen[comic.id]) continue;
      seen[comic.id] = true;
      comics.push(comic);
    }
    return comics;
  }

  parseMaxPage(document) {
    let maxPage = 1;
    for (let link of document.querySelectorAll("a[href]")) {
      let match = this.attribute(link, "href").match(/\/page\/(\d+)(?:[/?#]|$)/);
      if (match) maxPage = Math.max(maxPage, Number(match[1]));
    }
    return maxPage;
  }

  async loadList(path, page) {
    let res = await this.request(this.pageUrl(path, page));
    let document = new HtmlDocument(res.body);
    let comics = this.parseComics(
      document,
      ".comic-list > li, .ranking-list > li"
    );
    let result = { comics: comics, maxPage: this.parseMaxPage(document) };
    document.dispose();
    return result;
  }

  explore = [
    {
      title: "豆包漫画",
      type: "multiPartPage",
      load: async () => {
        let result = [];
        let home = await this.request("/");
        let document = new HtmlDocument(home.body);
        for (let panel of document.querySelectorAll(".panel.panel-default")) {
          let heading = panel.querySelector(".panel-head h2");
          let title = this.textOf(heading);
          if (!title) continue;
          let comics = this.parseComics(panel, ".comic-list > li");
          if (comics.length === 0) {
            comics = this.parseComics(panel, ".ranking-list > li");
          }
          if (!comics.length) continue;
          let more = panel.querySelector(".panel-head h2 a[href]");
          result.push({
            title: title,
            comics: comics,
            viewMore: more
              ? "category:" + title + "@" + this.attribute(more, "href")
              : undefined,
          });
        }
        document.dispose();

        let latest = await this.loadList("/update", 1);
        if (latest.comics.length) {
          result.push({
            title: "最近更新",
            comics: latest.comics.slice(0, 12),
            viewMore: "category:最近更新@/update",
          });
        }

        let ranking = await this.loadList("/rank", 1);
        if (ranking.comics.length) {
          result.push({
            title: "排行榜",
            comics: ranking.comics.slice(0, 12),
            viewMore: "category:排行榜@/rank",
          });
        }
        return result;
      },
    },
  ];

  category = {
    title: "豆包漫画",
    parts: [
      {
        name: "地区",
        type: "fixed",
        categories: ["国内漫画", "日本漫画", "韩国漫画", "欧美漫画"],
        itemType: "category",
        categoryParams: [
          "/list/area/guonei",
          "/list/area/riben",
          "/list/area/hanguo",
          "/list/area/oumei",
        ],
      },
    ],
    enableRankingPage: false,
  };

  categoryComics = {
    load: async (category, param, options, page) => {
      let path = String(param || "/list/area/guonei");
      if (path.indexOf("/") !== 0) path = "/list/area/" + path;
      return this.loadList(path, page);
    },
    optionList: [],
  };

  search = {
    load: async (keyword, options, page) => {
      let query = encodeURIComponent(String(keyword || "").trim());
      return this.loadList("/search?q=" + query, page);
    },
    optionList: [],
  };

  comic = {
    loadInfo: async (id) => {
      let url = this.absoluteUrl(id);
      let res = await this.request(id);
      let document = new HtmlDocument(res.body);
      let title = this.textOf(document.querySelector(".comic-info .info h3 a"));
      let coverNode = document.querySelector(".comic-info .pic img");
      let cover = this.attribute(coverNode, "data-original") ||
        this.attribute(coverNode, "src");
      let description = this.textOf(document.querySelector(".comic-info .info .text"));
      description = description.replace(/^简介\s*[：:]\s*/, "");
      let author = "";
      let status = "";
      let updateTime = "";
      let categories = [];
      for (let node of document.querySelectorAll(".comic-info .info > .row > span")) {
        let value = this.textOf(node);
        if (value.indexOf("作者：") === 0 || value.indexOf("作者:") === 0) {
          author = value.replace(/^作者\s*[：:]\s*/, "");
        } else if (value.indexOf("标签：") === 0 || value.indexOf("标签:") === 0) {
          categories = value.replace(/^标签\s*[：:]\s*/, "").split(/[\s、，,]+/).filter(Boolean);
        } else if (value.indexOf("状态：") === 0 || value.indexOf("状态:") === 0) {
          status = value.replace(/^状态\s*[：:]\s*/, "");
        } else if (value.indexOf("更新时间：") === 0 || value.indexOf("更新时间:") === 0) {
          updateTime = value.replace(/^更新时间\s*[：:]\s*/, "");
        }
      }

      let chapters = new Map();
      for (let node of document.querySelectorAll(".panel-chapter .episode-box a[href*='/detail/']")) {
        let chapterId = this.attribute(node, "href");
        let chapterTitle = this.textOf(node);
        if (chapterId && chapterTitle) chapters.set(chapterId, chapterTitle);
      }
      let tags = { 作者: author ? [author] : [], 分类: categories };
      if (status) tags["状态"] = [status];
      if (updateTime) tags["更新时间"] = [updateTime];
      let result = new ComicDetails({
        title: title || "豆包漫画",
        subTitle: author,
        cover: this.absoluteUrl(cover),
        description: description,
        tags: tags,
        chapters: chapters,
        updateTime: updateTime,
        url: url,
      });
      document.dispose();
      return result;
    },

    loadEp: async (comicId, epId) => {
      let res = await this.request(epId);
      let match = res.body.match(/var\s+params\s*=\s*'([^']+)'\s*;/);
      if (!match) throw "未找到本章的图片数据";
      let encoded = JSON.parse('"' + match[1] + '"');
      let encrypted = Convert.decodeBase64(encoded);
      if (encrypted.byteLength <= 16) throw "本章图片数据无效";
      let decrypted = Convert.decryptAesCbc(
        encrypted.slice(16),
        Convert.encodeUtf8("5V&RoR%Jf@pJPydF"),
        encrypted.slice(0, 16)
      );
      let data = JSON.parse(Convert.decodeUtf8(decrypted));
      let images = [];
      for (let image of data.chapter_images || []) {
        if (image) images.push(String(image));
      }
      if (!images.length) throw "本章中未找到漫画图片";
      return { images: images };
    },

    onImageLoad: () => ({ headers: {} }),
    onThumbnailLoad: () => ({ headers: this.headers }),
    link: {
      domains: ["doubaomanhua.com", "www.doubaomanhua.com"],
      linkToId: (url) => {
        let match = String(url || "").match(/https?:\/\/[^/]+(\/detail\/[^/?#]+)/i);
        return match ? "https://www.doubaomanhua.com" + match[1] : null;
      },
    },
  };
}
