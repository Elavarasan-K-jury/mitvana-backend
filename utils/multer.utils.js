import multer from "multer";

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "public/uploads"); // Set the destination folder
  },
  filename: (req, file, cb) => {
    console.log(file);
    cb(null, file.fieldname + "-" + file.originalname); // Set the file name with extension
  },
});

const upload = multer({ storage });

export default upload;
