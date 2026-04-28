import Registration from "../models/Registration.js";

/* AUTO GENERATE REGISTER NUMBER (Zuqa001, Zuqa002...) */
const generateRegisterNo = async () => {
  try {
    const last = await Registration.findOne()
      .sort({ createdAt: -1 })
      .select("registerNo");

    if (!last || !last.registerNo) return "Zuqa001";

    const num = parseInt(last.registerNo.replace("Zuqa", ""), 10);
    if (isNaN(num)) return "Zuqa001";
    
    const nextNum = num + 1;
    return `Zuqa${String(nextNum).padStart(3, "0")}`;
  } catch (error) {
    console.error("Error generating register number:", error);
    return `Zuqa${Date.now()}`; // Fallback
  }
};

/* CREATE NEW REGISTRATION (Public) */
export const createRegistration = async (req, res) => {
  try {
    const data = req.body;
    
    console.log("Received registration data:", {
      name: data.name,
      mobile: data.mobile,
      hasPhoto: !!data.photoUrl,
      hasSignature: !!data.signatureUrl,
      hasAadhaar: !!data.aadhaarUrl
    });

    // Server-side validation for required fields
    const requiredFields = ['name', 'mobile', 'aadhar'];
    const missingFields = requiredFields.filter(field => !data[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({ 
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}` 
      });
    }

    // Server-side validation for required files
    if (!data.photoUrl || !data.signatureUrl || !data.aadhaarUrl) {
      return res.status(400).json({ 
        success: false,
        message: "Required files missing. Please upload Photo, Signature, and Aadhaar card." 
      });
    }

    if (!data.agreedToTerms) {
      return res.status(400).json({ 
        success: false,
        message: "You must accept the terms and conditions" 
      });
    }

    // Validate Aadhaar number (12 digits)
    const aadharRegex = /^\d{12}$/;
    if (!aadharRegex.test(data.aadhar)) {
      return res.status(400).json({ 
        success: false,
        message: "Invalid Aadhaar number. Must be 12 digits." 
      });
    }

    // Check if mobile number already exists
    const existingMobile = await Registration.findOne({ mobile: data.mobile });
    if (existingMobile) {
      return res.status(400).json({ 
        success: false,
        message: "Mobile number already registered" 
      });
    }

    // Check if Aadhaar number already exists
    const existingAadhar = await Registration.findOne({ aadhar: data.aadhar });
    if (existingAadhar) {
      return res.status(400).json({ 
        success: false,
        message: "Aadhaar number already registered" 
      });
    }

    // Generate the custom ID
    const registerNo = await generateRegisterNo();

    // Create entry with all fields from req.body
    const newRegistration = new Registration({
      ...data,
      registerNo,
      status: "active"
    });

    const saved = await newRegistration.save();

    res.status(201).json({
      success: true,
      message: "Registration Successful",
      data: {
        registerNo: saved.registerNo,
        name: saved.name,
        mobile: saved.mobile,
        status: saved.status,
        createdAt: saved.createdAt
      }
    });
    
  } catch (err) {
    console.error("Registration Error Details:", err);
    
    // Handle duplicate key errors
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      return res.status(400).json({ 
        success: false,
        message: `${field} already exists. Please use a different ${field}.` 
      });
    }
    
    // Handle validation errors
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ 
        success: false,
        message: `Validation error: ${messages.join(', ')}` 
      });
    }
    
    res.status(500).json({ 
      success: false,
      message: "Internal Server Error", 
      error: err.message 
    });
  }
};

/* GET ALL REGISTRATIONS (Admin) */
export const getRegistrations = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status } = req.query;
    const query = {};
    
    // Add status filter if provided
    if (status && status !== 'all') {
      query.status = status;
    }
    
    // Add search functionality
    if (search && search.trim()) {
      const searchRegex = { $regex: search.trim(), $options: 'i' };
      query.$or = [
        { name: searchRegex },
        { mobile: searchRegex },
        { registerNo: searchRegex },
        { email: searchRegex },
        { aadhar: searchRegex }
      ];
    }
    
    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { createdAt: -1 }
    };
    
    const list = await Registration.find(query)
      .sort({ createdAt: -1 })
      .limit(options.limit)
      .skip((options.page - 1) * options.limit);
    
    const total = await Registration.countDocuments(query);
    
    res.json({
      success: true,
      data: list,
      pagination: {
        currentPage: options.page,
        totalPages: Math.ceil(total / options.limit),
        totalItems: total,
        itemsPerPage: options.limit,
        hasNextPage: options.page < Math.ceil(total / options.limit),
        hasPrevPage: options.page > 1
      }
    });
  } catch (err) {
    console.error("Fetch error:", err);
    res.status(500).json({ 
      success: false,
      message: "Failed to fetch registrations",
      error: err.message 
    });
  }
};

/* GET REGISTRATION BY ID (Admin) */
export const getRegistrationById = async (req, res) => {
  try {
    const item = await Registration.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ 
        success: false,
        message: "Registration not found" 
      });
    }
    res.json({
      success: true,
      data: item
    });
  } catch (err) {
    console.error("Fetch by ID error:", err);
    res.status(500).json({ 
      success: false,
      message: "Failed to fetch registration",
      error: err.message 
    });
  }
};

/* GET REGISTRATION BY REGISTER NUMBER (Admin) */
export const getRegistrationByRegisterNo = async (req, res) => {
  try {
    const { registerNo } = req.params;
    const item = await Registration.findOne({ registerNo });
    
    if (!item) {
      return res.status(404).json({ 
        success: false,
        message: `Registration with number ${registerNo} not found` 
      });
    }
    
    res.json({
      success: true,
      data: item
    });
  } catch (err) {
    console.error("Fetch by register number error:", err);
    res.status(500).json({ 
      success: false,
      message: "Failed to fetch registration",
      error: err.message 
    });
  }
};

/* UPDATE REGISTRATION (Admin) */
export const updateRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    // Prevent updating sensitive fields
    const allowedUpdates = [
      'name', 'mobile', 'email', 'address', 'bloodGroup', 'nationality',
      'parentName', 'parentContact', 'guardianName', 'guardianContact',
      'checkinDate', 'lockIn', 'companyName', 'companyAddress',
      'vehicleType', 'vehicleNumber', 'reference', 'status', 'gender',
      'maritalStatus', 'dob'
    ];
    
    const filteredUpdates = {};
    Object.keys(updates).forEach(key => {
      if (allowedUpdates.includes(key)) {
        filteredUpdates[key] = updates[key];
      }
    });
    
    // If trying to update sensitive fields, return error
    const sensitiveFields = ['aadhar', 'aadhaarUrl', 'photoUrl', 'signatureUrl', 'registerNo'];
    const attemptedSensitive = Object.keys(updates).filter(key => sensitiveFields.includes(key));
    if (attemptedSensitive.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot update sensitive fields: ${attemptedSensitive.join(', ')}`
      });
    }
    
    const updated = await Registration.findByIdAndUpdate(
      id,
      filteredUpdates,
      { new: true, runValidators: true }
    );
    
    if (!updated) {
      return res.status(404).json({ 
        success: false,
        message: "Registration not found" 
      });
    }
    
    res.json({
      success: true,
      message: "Registration updated successfully",
      data: updated
    });
  } catch (err) {
    console.error("Update error:", err);
    res.status(500).json({ 
      success: false,
      message: "Update failed",
      error: err.message 
    });
  }
};

/* DELETE REGISTRATION (Admin) */
export const deleteRegistration = async (req, res) => {
  try {
    const deleted = await Registration.findByIdAndDelete(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ 
        success: false,
        message: "Registration not found" 
      });
    }
    
    res.json({
      success: true,
      message: "Registration deleted successfully",
      data: {
        id: deleted._id,
        registerNo: deleted.registerNo,
        name: deleted.name,
        mobile: deleted.mobile
      }
    });
  } catch (err) {
    console.error("Delete error:", err);
    res.status(500).json({ 
      success: false,
      message: "Delete failed",
      error: err.message 
    });
  }
};

/* GET REGISTRATION STATISTICS (Admin) */
export const getRegistrationStats = async (req, res) => {
  try {
    const total = await Registration.countDocuments();
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayRegistrations = await Registration.countDocuments({
      createdAt: { $gte: today }
    });
    
    const thisWeek = new Date();
    thisWeek.setDate(thisWeek.getDate() - 7);
    thisWeek.setHours(0, 0, 0, 0);
    
    const weeklyRegistrations = await Registration.countDocuments({
      createdAt: { $gte: thisWeek }
    });
    
    const thisMonth = new Date();
    thisMonth.setMonth(thisMonth.getMonth() - 1);
    thisMonth.setHours(0, 0, 0, 0);
    
    const monthlyRegistrations = await Registration.countDocuments({
      createdAt: { $gte: thisMonth }
    });
    
    const activeRegistrations = await Registration.countDocuments({
      status: "active"
    });
    
    const inactiveRegistrations = await Registration.countDocuments({
      status: "inactive"
    });
    
    // Get gender distribution
    const maleCount = await Registration.countDocuments({ gender: "Male" });
    const femaleCount = await Registration.countDocuments({ gender: "Female" });
    
    // Get recent registrations (last 5)
    const recentRegistrations = await Registration.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name registerNo mobile createdAt status');
    
    res.json({
      success: true,
      data: {
        total,
        today: todayRegistrations,
        weekly: weeklyRegistrations,
        monthly: monthlyRegistrations,
        active: activeRegistrations,
        inactive: inactiveRegistrations,
        gender: {
          male: maleCount,
          female: femaleCount
        },
        recent: recentRegistrations
      }
    });
  } catch (err) {
    console.error("Stats error:", err);
    res.status(500).json({ 
      success: false,
      message: "Failed to fetch statistics",
      error: err.message 
    });
  }
};