// src/apiConfig.js

// const API_BASE_URL = "https://api.nemarph.com:81/api";
// const MODEL_BASE_URL = "https://api.nemarph.com:81/models";
// const IMAGE_BASE_URL  = "https://api.nemarph.com:81/images/timekeeping_images";

// DEPLOYMENT
// const API_BASE_URL   = "/api";                // Laravel API endpoints
// const MODEL_BASE_URL = "/models";             // If you have a route/controller serving models
// const IMAGE_BASE_URL = "/images";

// LOCALHOST
// const API_BASE_URL = "/api";
// const IMAGE_BASE_URL  = "/images/timekeeping_images";
const MODEL_BASE_URL = "/models";
const IMAGE_BASE_URL = import.meta.env.VITE_IMAGE_BASE_URL || "http://127.0.0.1:8000/images/timekeeping_images";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

// const API_BASE_URL = "http://127.0.0.1:8000/api";
// const MODEL_BASE_URL = "http://127.0.0.1:8000/models";
// const IMAGE_BASE_URL  = "http://127.0.0.1:8000/images/timekeeping_images";

// This URL should be updated based on the environment (development, production, etc.)   

const API_ENDPOINTS = {
    //AUTHENTICATION
    companyName: `${API_BASE_URL}/company-name`,
    
    login:      `${API_BASE_URL}/loginEmp`,
    loginEmp:   `${API_BASE_URL}/loginEmp`,
    regEmp:     `${API_BASE_URL}/regEmp`,
    forgotPassword: `${API_BASE_URL}/forgot-password`,
    updateTempPassword: `${API_BASE_URL}/update-temp-password`,
    dashBoard:  `${API_BASE_URL}/dashBoard`,
    announcements: `${API_BASE_URL}/announcements`,
    createAnnouncement: `${API_BASE_URL}/announcements`,
    employeePortalSettings: `${API_BASE_URL}/employeePortalSettings`,
    updateEmployeePortalSettings: `${API_BASE_URL}/updateEmployeePortalSettings`,

    //Overtime
    fetchOvertimeApplications:  `${API_BASE_URL}/getOTAppHistory`,
    saveOvertimeApplication:    `${API_BASE_URL}/OTupsert`,
    cancelOvertimeApplication:  `${API_BASE_URL}/cancelOT`,
    OvertimeHistoryApplication: `${API_BASE_URL}/getOTApprInq`,
    approvedOvertimeHistory:    `${API_BASE_URL}/getOTApprHistory`,
    getOvertimeInquiry:         `${API_BASE_URL}/getOTInquiry`,
    getOvertimeInquiryApprover: `${API_BASE_URL}/getOTInquiryApprover`,
    overtimeApproval:           `${API_BASE_URL}/approvalOT`,

    //Leave
    fetchLeaveApplications:    `${API_BASE_URL}/getLVAppHistory`,
    leaveTypes:                `${API_BASE_URL}/leaveTypes`,
    cancelLeaveApplication:    `${API_BASE_URL}/cancelLV`,
    fetchLeaveBalance:         `${API_BASE_URL}/getLVBalance`,
    getLeaveInquiry:           `${API_BASE_URL}/getLVInquiry`,
    getLeaveInquiryApprover:   `${API_BASE_URL}/getLVInquiryApprover`,
    saveLeaveApplication:      `${API_BASE_URL}/upsertLV`,
    LeaveHistoryApplication:   `${API_BASE_URL}/getLVApprInq`,
    approvedLeaveHistory:      `${API_BASE_URL}/getLVApprHistory`,
    leaveApproval:             `${API_BASE_URL}/approvalLV`,

    //Official Business
    fetchOfficialBusinessApplicationsHistory:  `${API_BASE_URL}/getOBAppHistory`,
    fetchOfficialBusinessApplications:         `${API_BASE_URL}/getOBAppInq`,
    saveOfficialBusinessApplication:           `${API_BASE_URL}/upsertOB`,
    cancelOfficialBusinessApplication:         `${API_BASE_URL}/cancelOB`,
    OfficialBusinessHistoryApplication:        `${API_BASE_URL}/getOBApprInq`,
    approvedOfficialBusinessHistory:           `${API_BASE_URL}/getOBApprHistory`,
    getOfficialBusinessInquiry:                `${API_BASE_URL}/getOBInquiry`,
    getOfficialBusinessInquiryApprover:        `${API_BASE_URL}/getOBInquiryApprover`,
    officialBusinessApproval:                  `${API_BASE_URL}/approvalOB`,

    // Employee Shift / Shift Change
    employeeShifts:                 `${API_BASE_URL}/employeeShifts`,
    shiftCodes:                     `${API_BASE_URL}/shiftCodes`,
    employeeShiftTemplateData:      `${API_BASE_URL}/employeeShiftTemplateData`,
    uploadEmployeeShifts:           `${API_BASE_URL}/uploadEmployeeShifts`,
    upsertShiftChange:              `${API_BASE_URL}/upsertShiftChange`,
    shiftChangeApprovalInquiry:     `${API_BASE_URL}/getShiftChangeApprInq`,
    shiftChangeApprovalHistory:     `${API_BASE_URL}/getShiftChangeApprHistory`,
    approvalShiftChange:            `${API_BASE_URL}/approvalShiftChange`,

     
    // DTR
    upsertTimeIn:         `${API_BASE_URL}/upsertTimeIn`,
    saveImage:            `${API_BASE_URL}/saveImage`,
    getNewImageId:        `${API_BASE_URL}/getNewImageId`,
    getDTRRecords:        `${API_BASE_URL}/dtrRecords`,
    serverTime:           `${API_BASE_URL}/server-time`,

    getAllDTR:            `${API_BASE_URL}/getAllDTR`,
    getAllDTRHR:          `${API_BASE_URL}/getAllDTRHR`,

    getEmpBranchLoc:      `${API_BASE_URL}/empBranchLocation`,

    getDTRAppInq:         `${API_BASE_URL}/getDTRAppInq`,
    getDTRAppHistory:     `${API_BASE_URL}/getDTRAppHistory`,
    getDTRApprInq:        `${API_BASE_URL}/getDTRApprInq`,
    getDTRApprHistory:    `${API_BASE_URL}/getDTRApprHistory`,
    upsertDTR:            `${API_BASE_URL}/upsertDTR`,
    approvalDTR:          `${API_BASE_URL}/approvalDTR`,
    cancelDTR:            `${API_BASE_URL}/cancelDTR`,
    confirmDTR:           `${API_BASE_URL}/dtr/confirm`,

    dtrApproval:          `${API_BASE_URL}/dtr/approval`,

    // FACEIO
    faceioCheck:   `${API_BASE_URL}/faceio/check`,
    faceioEnroll:  `${API_BASE_URL}/faceio/enroll`,
    faceioDelete:  `${API_BASE_URL}/faceio/delete`,

    // Payslip
    payslipMain:             `${API_BASE_URL}/reports/payslip`,
    payslipLV:               `${API_BASE_URL}/reports/payslipLV`,
    payslipLN:               `${API_BASE_URL}/reports/payslipLN`,
    payslipCutoff:           `${API_BASE_URL}/reports/payslipCutoff`,
    payslipYTD:              `${API_BASE_URL}/reports/payslipYTD`,
    payslipRange:            `${API_BASE_URL}/reports/payslipRange`,

    upsertOffset:            `${API_BASE_URL}/upsertOffset`,
    cancelOffset:            `${API_BASE_URL}/cancelOffset`,
    getOffsetAppHistory:     `${API_BASE_URL}/getOffsetAppHistory`,
    getDTROffset:            `${API_BASE_URL}/getDTROffset`,
    getOffsetApprInq:        `${API_BASE_URL}/getOffsetApprInq`,
    getOffsetApprHistory:    `${API_BASE_URL}/getOffsetApprHistory`,
    ApprovalOffset:          `${API_BASE_URL}/approvalOffset`,

};

export { IMAGE_BASE_URL };
export { MODEL_BASE_URL };
export default API_ENDPOINTS;
