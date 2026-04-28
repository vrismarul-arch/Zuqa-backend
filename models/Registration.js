import mongoose from "mongoose";

const registrationSchema = new mongoose.Schema(
  {
    registerNo: { type: String, unique: true, index: true },
    
    // Personal Information
    name: { type: String, required: true },
    gender: { type: String },
    maritalStatus: { type: String },
    dob: { type: String },
    bloodGroup: { type: String },
    nationality: { type: String },
    
    // Contact Information
    mobile: { type: String, required: true, unique: true },
    email: { type: String },
    address: { type: String },
    
    // Aadhaar Information
    aadhar: { type: String, required: true, unique: true },
    aadhaarUrl: { type: String, required: true },
    
    // Family Information
    parentName: { type: String },
    parentContact: { type: String },
    guardianName: { type: String },
    guardianContact: { type: String },
    
    // Stay Information
    checkinDate: { type: String },
    lockIn: { type: String },
    apartmentName: { type: String },
    apartmentAddress: { type: String },
    
    // Employment/Education Information
    companyName: { type: String },
    companyAddress: { type: String },
    vehicleType: { type: String },
    vehicleNumber: { type: String },
    
    // Reference & Documents
    reference: [{ type: String }],
    photoUrl: { type: String, required: true },
    signatureUrl: { type: String, required: true },
    
    // Terms & Status
    agreedToTerms: { type: Boolean, required: true },
    status: { type: String, default: "active", enum: ["active", "inactive", "blocked"] }
    
  },
  { timestamps: true }
);

// Create indexes for better query performance
registrationSchema.index({ mobile: 1 });
registrationSchema.index({ aadhar: 1 });
registrationSchema.index({ registerNo: 1 });
registrationSchema.index({ name: 1 });
registrationSchema.index({ createdAt: -1 });
registrationSchema.index({ status: 1 });

export default mongoose.model("Registration", registrationSchema);