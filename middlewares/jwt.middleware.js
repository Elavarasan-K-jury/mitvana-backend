import model from "../model/index.js";

import { verifyToken } from "../utils/jwt.utils.js"; // Adjust path as needed

export const JWTValidation = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded; // Attach user information to the request object
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};
export const optionalJWTValidation = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    req.user = null; // No token provided, proceed without user
    return next();
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded; // Attach user information to the request object
    next();
  } catch (error) {
    req.user = null; // Invalid or expired token, proceed as guest
    next();
  }
};



export const AdminValidation = async (req, res, next) => {
  try {
    const userId = req.user.id; // Assuming the token contains the user ID in 'id' field
    const user = await model.UserModel.findById(userId);

    if (!user || !user.isAdmin) {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    next(); // User is admin, proceed to the next middleware/route handler
  } catch (error) {
    res
      .status(500)
      .json({ message: "Server error. Could not verify admin status." });
  }
};
