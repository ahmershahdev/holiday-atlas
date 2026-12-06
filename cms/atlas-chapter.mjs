export default {
  name: "atlasChapter",
  title: "Atlas chapter",
  type: "document",
  fields: [
    { name: "order", title: "Order", type: "number", validation: (rule) => rule.required().integer() },
    { name: "title", title: "Title", type: "string", validation: (rule) => rule.required() },
    { name: "body", title: "Body", type: "text", validation: (rule) => rule.required() },
    { name: "sourceLabel", title: "Source label", type: "string", validation: (rule) => rule.required() },
    { name: "sourceUrl", title: "Source URL", type: "url", validation: (rule) => rule.required().uri({ scheme: ["https"] }) },
  ],
};
