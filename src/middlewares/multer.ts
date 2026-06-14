import multer from "multer";

const storage = multer.memoryStorage();
const upload = multer({ storage });

export const singleUpload = upload.single("photo");
export const singleImgUpload = upload.single("img");
export const mutliUpload = upload.array("photos", 5);
