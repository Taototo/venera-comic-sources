/** @type {import('../_venera_.js')} */
class PrivateGallery18 extends ComicSource {
  name = "18GAL（18+）";
  key = "private_gallery18";
  version = "1.0.1";
  minAppVersion = "1.0.0";
  url = "https://cdn.jsdelivr.net/gh/Taototo/venera-comic-sources@main/sources/private/gallery18.js?v=1.0.1";
  baseUrl = "https://18gallery.com";

  get headers() {
    return {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9,zh-CN;q=0.8",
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
    if (res.status !== 200) throw "18GAL 请求失败: " + res.status;
    return res;
  }

  pagePath(path, page) {
    let current = Number(page) || 1;
    if (current <= 1) return path;
    if (path.indexOf("/cat/") === 0) {
      return path.replace(/\/+$/, "") + "/page/" + current + "/";
    }
    return path + (path.indexOf("?") >= 0 ? "&" : "?") + "page=" + current;
  }

  parseComics(document) {
    let comics = [];
    let seen = {};
    for (let link of document.querySelectorAll("a[href*='/gallery/']")) {
      let id = this.attribute(link, "href");
      let image = link.querySelector("img");
      if (!image) continue;
      let title =
        this.attribute(image, "alt") ||
        this.textOf(link.querySelector("h2, h3, .gallery-title"));
      let cover = this.attribute(image, "src") || this.attribute(image, "data-src");
      if (!id || !title || !cover || seen[id]) continue;
      seen[id] = true;
      comics.push(
        new Comic({
          id: id,
          title: title,
          cover: this.absoluteUrl(cover),
        })
      );
    }
    return comics;
  }

  parsePageCount(document, page) {
    let maxPage = Number(page) || 1;
    for (let link of document.querySelectorAll("a[href]")) {
      let href = this.attribute(link, "href");
      let match =
        href.match(/\/page\/(\d+)\//) ||
        href.match(/[?&]page=(\d+)/);
      if (match) maxPage = Math.max(maxPage, Number(match[1]));
    }
    return maxPage;
  }

  async loadList(path, page) {
    let res = await this.request(this.pagePath(path, page));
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
      title: "18GAL",
      type: "multiPartPage",
      load: async () => {
        let sections = [
          ["最新", "/latest/"],
          ["热门", "/popular/"],
          ["Cosplay", "/cat/cosplay/"],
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
    title: "18GAL",
    parts: [
      {
        name: "分类",
        type: "fixed",
        categories: ["最新", "热门", "Cosplay", "日本", "韩国"],
        itemType: "category",
        categoryParams: [
          "/latest/",
          "/popular/",
          "/cat/cosplay/",
          "/cat/japan/",
          "/cat/korean/",
        ],
      },
    ],
    enableRankingPage: false,
  };

  categoryComics = {
    load: async (category, param, options, page) =>
      this.loadList(String(param || "/latest/"), page),
    optionList: [],
  };

  search = {
    load: async (keyword, options, page) => {
      let path = "/s/?q=" + encodeURIComponent(String(keyword || "").trim());
      return this.loadList(path, page);
    },
    optionList: [],
    enableTagsSuggestions: false,
    onTagSuggestionSelected: (namespace, tag) => String(namespace) + ":" + String(tag),
  };

  comic = {
    loadInfo: async (id) => {
      let url = this.absoluteUrl(id);
      let res = await this.request(id);
      let document = new HtmlDocument(res.body);
      let title = this.textOf(document.querySelector(".article-title"));
      let imageNodes = document.querySelectorAll(
        ".article-content img[src*='img.18gallery.com']"
      );
      let images = [];
      for (let node of imageNodes) {
        let image = this.absoluteUrl(this.attribute(node, "src"));
        if (image && images.indexOf(image) < 0) images.push(image);
      }
      let cover = images.length > 0 ? images[0] : "";
      let categories = [];
      for (let node of document.querySelectorAll("a[href^='/cat/']")) {
        let value = this.textOf(node);
        if (value && categories.indexOf(value) < 0) categories.push(value);
      }
      let meta = document.querySelectorAll(".article-container li.meta-item");
      let updateTime = meta.length > 0 ? this.textOf(meta[0]) : "";
      let imageCount = meta.length > 1 ? this.textOf(meta[1]) : "";
      let descriptionNode = document.querySelector('meta[name="description"]');
      let description = this.attribute(descriptionNode, "content");
      let chapters = new Map();
      chapters.set(url, imageCount || "全部图片");
      let details = new ComicDetails({
        title: title || "18GAL",
        cover: cover,
        description: description,
        tags: {
          分类: categories,
          日期: updateTime ? [updateTime] : [],
          图片: imageCount ? [imageCount] : [],
        },
        chapters: chapters,
        updateTime: updateTime,
        url: url,
      });
      document.dispose();
      return details;
    },

    loadEp: async (comicId, epId) => {
      let firstPath = String(epId || comicId);
      let firstRes = await this.request(firstPath);
      let firstDocument = new HtmlDocument(firstRes.body);
      let maxPage = this.parsePageCount(firstDocument, 1);
      let imageNodes = firstDocument.querySelectorAll(
        ".article-content img[src*='img.18gallery.com']"
      );
      let images = [];
      for (let node of imageNodes) {
        let image = this.absoluteUrl(this.attribute(node, "src"));
        if (image && images.indexOf(image) < 0) images.push(image);
      }
      firstDocument.dispose();

      let basePath = this.pathOf(firstPath);
      for (let page = 2; page <= maxPage; page++) {
        let pagePath = basePath.replace(/\/+$/, "") + "/page/" + page + "/";
        let res = await this.request(pagePath);
        let document = new HtmlDocument(res.body);
        for (let node of document.querySelectorAll(
          ".article-content img[src*='img.18gallery.com']"
        )) {
          let image = this.absoluteUrl(this.attribute(node, "src"));
          if (image && images.indexOf(image) < 0) images.push(image);
        }
        document.dispose();
      }
      if (images.length === 0) throw "画廊中未找到图片";
      return { images: images };
    },

    onImageLoad: (url, comicId, epId) => ({
      headers: Object.assign({}, this.headers, {
        Referer: epId ? this.absoluteUrl(epId) : this.baseUrl + "/",
      }),
    }),
    onThumbnailLoad: () => ({ headers: this.headers }),
    link: {
      domains: ["18gallery.com", "www.18gallery.com"],
      linkToId: (url) => {
        let match = String(url || "").match(
          /^(https?:\/\/[^/]+\/gallery\/[^?#]+\/?)/i
        );
        return match ? match[1] : null;
      },
    },
  };

  pathOf(value) {
    let input = String(value || "/");
    let match = input.match(/^https?:\/\/[^/]+(\/.*)?$/i);
    return match ? match[1] || "/" : input;
  }
}
