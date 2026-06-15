export const pagination = async (req, res, next) => {
  let limit = +parseInt(req.query.limit) || +parseInt(process.env.LIMIT) || 10;
  let skip = (req.query.page - 1) * limit || 0;
  let page = +parseInt(req.query.page) || 1;

  req.pagination = { limit: limit, skip: skip, page: page };

  next();
};
