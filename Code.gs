/**
 * ECOSYSTEM RECOGNITION PLATFORM ENGINE
 * Core Control Router for Live Warehouses & Test Sandboxes
 */

const GLOBAL_SYSTEM_CONFIG = {
  // 🌍 GLOBAL CONFIGURATION ANCHOR: CORE DATA SYSTEM
  CORE_HUB_ID: "1O3YUZqrq6o0i5mf7B__FgMYndR61yw4bResf2RDfYQ0",
  VAULT_ROOT_FOLDER_ID: "1jwV-3aqCSd804G51FdGb0AfpqwgwYRRQ",
  SPOKE_EVALUATIONS_ID: "1FueMRIcYxbE-30Awb8b3s3_ChrDq7bNsk-FRQmb5_Wk", 
  SPOKE_ATTENDANCE_ID: "11i7It5g5xXyT1dwJ_mnfoDtzCxJZDKyHp_l7b1DH6WM",
  SPOKE_FINANCIALS_ID: "1REgMO_SvWt_HmYqczLUXmaJAlr5SZgVRX8q8vflZN5c",


  // 🌍 GLOBAL CONFIGURATION ANCHOR: DEMO DATA SYSTEM
  DEMO_CORE_HUB_ID: "1YZfUBsx3NzdVQ6GxiwoJcQjJ3sNeNy0p2VGDr7uUg7k",
  DEMO_SPOKE_EVALUATIONS_ID: "1bJUeMUcU9r9eOkH1BcS7CDf4ArYyBIpLiGRk9X7enx4",
  DEMO_SPOKE_ATTENDANCE_ID: "13ETYFEH1Y4tVSYmbH1LCmAm70oQucQnnMl9EG9Jp0hY",
  DEMO_SPOKE_FINANCIALS_ID: "1qFKzMNAXhFQ5auS3ashgD3bZwf4WWSnNv-u71-hNtRA",

  // 🌍 GLOBAL CONFIGURATION ANCHOR: IDENTITY & ACCESS MANAGEMENT SYSTEM

  CONFIG_IAM_MASTER_ID: "1Ge1y-BOPhM0MtMTichv2Jv1PBVwMwKKsu3prw7a98O4",
  DEMO_CONFIG_IAM_MASTER_ID :"1wcQGdHqKBlMrMDvMmzc1nKr-6Nu6fHKfxyPr6M5ua0I",

  GLOBAL_TIMEZONE: "Asia/Kolkata"
}; 
//This is the entry point of a Google Apps Script web application. (Main)
function doGet(e) {
  var appModule = (e && e.parameter && e.parameter.app) || "eval";
  var academyId = (e && e.parameter && e.parameter.school) || "default";
  var fileName = "App_Performance_Engine";
  
  if (appModule === "attendance") fileName = "App_Attendance_System";
  if (appModule === "billing")    fileName = "App_Financial_Dashboard";
  if (appModule === "onboarding") fileName = "App_Onboarding_Form";
  if (appModule === "staff")      fileName = "App_Staff_Board";
 
  if (appModule === "custom_session") fileName = "App_Custom_Session";
  if (appModule === "eval_report")    fileName = "App_Evaluation_Report";
  
var template = HtmlService.createTemplateFromFile(fileName);
  var branding = getBrandingConfig(academyId);

  template.brandAcademyName = branding.Academy_Name;
  template.brandLogoUrl = branding.Logo_URL;
  template.brandColorPrimary = branding.Color_Primary;
  template.brandColorDark = branding.Color_Dark;
  template.brandColorLight = branding.Color_Light;
  template.brandColorBorder = branding.Color_Border;
  template.brandColorBlue = branding.Color_Blue;
  template.brandColorSuccess = branding.Color_Success;

  // Pass through custom-session URL params server-side, since window.location.search
  // inside the rendered iframe does not reflect the outer page's real query string.
template.urlSessionName = (e && e.parameter && e.parameter.session) || "";
template.urlCoachEmail = (e && e.parameter && e.parameter.coach) || "";
template.urlIsDemoMode = (e && e.parameter && e.parameter.demo === "true");
template.urlPageMode = (e && e.parameter && e.parameter.mode) || "entry";
template.deployedUrl = ScriptApp.getService().getUrl();
template.currentAppName = appModule;

  return template.evaluate()
      .setTitle(branding.Academy_Name + ' Management Suite')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
}
//called when performance engine starts
//loads all the data and send it to the frontend
function getPerformanceEngineContext(isDemoMode, staffEmail) {
  try {
    var userEmail = staffEmail || Session.getActiveUser().getEmail();
    var hasValidEmail = (userEmail && userEmail.trim() !== "");
    
    var targetHubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    if (!targetHubId) throw new Error("Target Master Hub ID mapping key is unconfigured.");
    
    var hubSS = SpreadsheetApp.openById(targetHubId);
    
    var staffValues = hubSS.getSheetByName("Staff_Registry").getDataRange().getValues();
    var facilityValues = hubSS.getSheetByName("Facilities_Matrix").getDataRange().getValues();
    var batchValues = hubSS.getSheetByName("Batches_Registry").getDataRange().getValues();
    var rosterValues = hubSS.getSheetByName("Academy_Roster").getDataRange().getValues();
    
    var staffObjects = parseSheetToObjects(staffValues);
    var currentStaff = staffObjects.find(function(s) {
        return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (userEmail || "").toLowerCase().trim();
    });
        var isAdminUser = currentStaff && (currentStaff.Role_Type === "Director" || currentStaff.Role_Type === "Admin");
    var rolePermissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");
    
    var masterPayload = {
      coaches: parseColumnToFilteredArray(staffValues, "Email_Address"),
      facilities: parseSheetToObjects(facilityValues),
      batches: parseSheetToObjects(batchValues),
      players: parseSheetToObjects(rosterValues),
      
      currentUserEmailTrace: userEmail,
      isAdmin: isAdminUser || false,
      permissions: rolePermissions,
      isIdentityWarm: hasValidEmail,
      isHealthyPayload: true,
      environmentModeActive: isDemoMode ? "DEMO_SANDBOX" : "LIVE_PRODUCTION"
    };
    
    if (hasValidEmail && masterPayload.coaches.indexOf(userEmail) === -1) {
      masterPayload.coaches.unshift(userEmail);
    }
    
    return JSON.parse(JSON.stringify(masterPayload));

  } catch (globalServerCrash) {
    return {
      coaches: ["samirkamerkar@kempfc.com"],
      facilities: [], batches: [], players: [],
      currentUserEmailTrace: "LIMIT_RESTRICTION_ERROR",
      isAdmin: true,
      isIdentityWarm: false,
      isHealthyPayload: false,
      serverErrorMessage: globalServerCrash.toString()
    };
  }
}

/************** Autheintication strategy switch 7th June 2026
/************** Autheintication strategy switch 7th June 2026 
 * Removing the serverside identity verification, in favor of simple client side IAM module
function getIdentityVerificationPacket() {
  var activeUserEmail = Session.getActiveUser().getEmail();
  var isTokenWarm = (activeUserEmail && activeUserEmail.trim() !== "");
  var webAppUrl = ScriptApp.getService().getUrl();
  
  // ⚡ HARDENED RUNTIME MODIFICATION: Deflect platform exceptions via localized try/catch block
  var nativeAuthStatus = "NOT_REQUIRED";
  var nativeAuthUrl = webAppUrl; // Initialize the deployment endpoint as the standard fallback route

  try {
    var authInfo = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL);
    nativeAuthStatus = authInfo.getAuthorizationStatus().toString(); // Returns "REQUIRED" or "NOT_REQUIRED"
    var checkUrl = authInfo.getAuthorizationUrl();
    if (checkUrl) nativeAuthUrl = checkUrl;
  } catch (authProbeError) {
    // Catch platform exception cleanly when triggered by an completely unauthenticated consumer browser context
    nativeAuthStatus = "REQUIRED";
    // Force direct fallback route lock to clear container masking on the subsequent popup handshake execution thread
    nativeAuthUrl = webAppUrl;
  }


  var verificationResult = {
    currentUserEmail: activeUserEmail,
    isIdentityWarm: isTokenWarm,
    isRegisteredStaffMatch: false,
    scriptWebAppUrl: webAppUrl,
    googleAuthStatus: nativeAuthStatus,
    googleAuthUrl: nativeAuthUrl
  };
  
  if (isTokenWarm) {
    var isSystemAdmin = (activeUserEmail.toLowerCase() === "samirkamerkar@kempfc.com");
    
    try {
      var hubSS = SpreadsheetApp.openById(GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID);
      var staffSheet = hubSS.getSheetByName("Staff_Registry");
      var staffValues = staffSheet.getDataRange().getValues();
      
      var emailIdx = staffValues[0].indexOf("Email_Address");
      if (emailIdx !== -1) {
        for (var r = 1; r < staffValues.length; r++) {
          var entry = staffValues[r][emailIdx] ? staffValues[r][emailIdx].toString().trim().toLowerCase() : "";
          if (entry === activeUserEmail.toLowerCase()) {
            verificationResult.isRegisteredStaffMatch = true;
            break;
          }
        }
      }
    } catch (sheetReadError) {
      verificationResult.isRegisteredStaffMatch = false;
    }
    
    if (isSystemAdmin) {
      verificationResult.isRegisteredStaffMatch = true;
    }
  }
  
  return verificationResult;
}
*/

function provisionNewEvaluationTab(newTabName, frameworkType, isDemoMode, templateType, customColumns, loggedInStaffEmail) {
  try {
    var hubIdForCheck = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSSForCheck = SpreadsheetApp.openById(hubIdForCheck);
    var staffObjectsForCheck = parseSheetToObjects(hubSSForCheck.getSheetByName("Staff_Registry").getDataRange().getValues());
    var loggedInStaff = staffObjectsForCheck.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (loggedInStaffEmail || "").toLowerCase().trim();
    });
    var evalPermissions = getRolePermissions(loggedInStaff ? loggedInStaff.Role_Type : "");
    if (!evalPermissions.canConductEvaluations) {
      return { success: false, error: "Permission denied: you are not authorized to create evaluation sessions." };
    }

    var targetWarehouseId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_EVALUATIONS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_EVALUATIONS_ID;
    var ss = SpreadsheetApp.openById(targetWarehouseId);
    
    if (ss.getSheetByName(newTabName)) {
      return { success: false, error: "A session tab named '" + newTabName + "' already exists." };
    }
    
    var newSheet = ss.insertSheet(newTabName);
    var typeLower = (frameworkType || "").toLowerCase();
    var systemHeaders;

    var commonScoringHeaders = [
    "tac_Game_awareness_Rating", "tac_Game_awareness_Notes",
    "tac_Decision_making_Rating", "tac_Decision_making_Notes",
    "tac_Reading_the_game_Rating", "tac_Reading_the_game_Notes",
    "tac_Tempo_control_Rating", "tac_Tempo_control_Notes",
    "tac_Identification_of_key_passes_Rating", "tac_Identification_of_key_passes_Notes",
    "tac_Positioning___spatial_awareness_Rating", "tac_Positioning___spatial_awareness_Notes",
    "tac_Movement_off_the_ball_Rating", "tac_Movement_off_the_ball_Notes",
    "tac_Transition_reaction_Rating", "tac_Transition_reaction_Notes",
    "tac_In_possession_contribution_Rating", "tac_In_possession_contribution_Notes",
    "tac_Out_of_possession_contribution_Rating", "tac_Out_of_possession_contribution_Notes",
    "phys_Speed___acceleration_Rating", "phys_Speed___acceleration_Notes",
    "phys_Endurance___match_fitness_Rating", "phys_Endurance___match_fitness_Notes",
    "phys_Repeated_high_intensity_actions_Rating", "phys_Repeated_high_intensity_actions_Notes",
    "phys_Agility___change_of_direction_Rating", "phys_Agility___change_of_direction_Notes",
    "phys_Athleticism_Rating", "phys_Athleticism_Notes",
    "phys_Stride_mechanics_Rating", "phys_Stride_mechanics_Notes",
    "phys_Running_with_the_ball_Rating", "phys_Running_with_the_ball_Notes",
    "phys_Strength___balance_in_duels_Rating", "phys_Strength___balance_in_duels_Notes",
    "phys_Reaction_speed_Rating", "phys_Reaction_speed_Notes",
    "psych_Communication_Rating", "psych_Communication_Notes",
    "psych_Competitiveness_Rating", "psych_Competitiveness_Notes",
    "psych_Work_rate_Rating", "psych_Work_rate_Notes",
    "psych_Coachability_Rating", "psych_Coachability_Notes",
    "psych_Confidence_Rating", "psych_Confidence_Notes",
    "psych_Composure_Rating", "psych_Composure_Notes"
];

    var technicalScoringHeaders = [
    "tech_Dribbling_NoPressure", "tech_Dribbling_UnderPressure", "tech_Dribbling_Notes",
    "tech_Passing_NoPressure", "tech_Passing_UnderPressure", "tech_Passing_Notes",
    "tech_Receiving_first_touch_NoPressure", "tech_Receiving_first_touch_UnderPressure", "tech_Receiving_first_touch_Notes",
    "tech_Ball_control_NoPressure", "tech_Ball_control_UnderPressure", "tech_Ball_control_Notes",
    "tech_Ball_shielding_NoPressure", "tech_Ball_shielding_UnderPressure", "tech_Ball_shielding_Notes",
    "tech_Shooting___finishing_NoPressure", "tech_Shooting___finishing_UnderPressure", "tech_Shooting___finishing_Notes",
    "tech_Crossing___delivery_NoPressure", "tech_Crossing___delivery_UnderPressure", "tech_Crossing___delivery_Notes",
    "tech_Turning___body_orientation_NoPressure", "tech_Turning___body_orientation_UnderPressure", "tech_Turning___body_orientation_Notes",
    "tech_1v1_attacking_ability_NoPressure", "tech_1v1_attacking_ability_UnderPressure", "tech_1v1_attacking_ability_Notes",
    "tech_1v1_defending___tackling_NoPressure", "tech_1v1_defending___tackling_UnderPressure", "tech_1v1_defending___tackling_Notes"
];

    var summaryHeaders = [
        "Overall_Score", "Recommended_Action", "Assessor_Name",
        "Major_Strengths", "Improvement_Areas", "Final_Comments",
        "Assessment_Date", "Logged_Coach_Email", "Timestamp"
    ];

    if (templateType === 'custom' && customColumns && customColumns.length > 0) {
    var requiredCustomIdentity = ["TX_Signature_Token", "Player_Name", "Trial_Number_Or_Bib", "Session_Date"];
    systemHeaders = requiredCustomIdentity.concat(customColumns);
} else if (typeLower === "trial") {
              // 🏃 Trial — full identity card + full scoring (technical included)
              systemHeaders = [
                  "TX_Signature_Token", "Player_Name", "Trial_Number_Or_Bib", "Evaluation_Type", "Evaluation_Cycle_Tag",
                  "Date_Of_Birth", "Preferred_Position", "Secondary_Position", "Dominant_Foot",
                  "Previous_Club_Experience", "Contact_Number", "Injury_Notes"
              ].concat(technicalScoringHeaders).concat(commonScoringHeaders).concat(summaryHeaders);
          } else if (typeLower === "club") {
        // ⚽ Club — roster lookup identity, technical metrics hidden in UI, no technical columns
        systemHeaders = [
            "TX_Signature_Token", "Player_Name", "Trial_Number_Or_Bib", "Evaluation_Type", "Evaluation_Cycle_Tag"
        ].concat(commonScoringHeaders).concat(summaryHeaders);

    } else {
        // 🎓 Academy (default) — roster lookup identity, Tactical/Physical/Psych only (no Technical — matches Club, matches UI)
        systemHeaders = [
            "TX_Signature_Token", "Player_Name", "Trial_Number_Or_Bib", "Evaluation_Type", "Evaluation_Cycle_Tag"
        ].concat(commonScoringHeaders).concat(summaryHeaders);
    }
    
    newSheet.getRange(1, 1, 1, systemHeaders.length).setValues([systemHeaders]);
    newSheet.getRange(1, 1, 1, systemHeaders.length).setFontWeight("bold").setBackground("#f1f5f9");
    
    return { success: true, message: "Successfully created tab '" + newTabName + "'." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function streamEvaluationToSpoke(playerData, selectedSessionTab, txId, isDemoMode, loggedInStaffEmail) {
  try {
    var hubIdForCheck = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSSForCheck = SpreadsheetApp.openById(hubIdForCheck);
    var staffObjectsForCheck = parseSheetToObjects(hubSSForCheck.getSheetByName("Staff_Registry").getDataRange().getValues());
    var loggedInStaff = staffObjectsForCheck.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (loggedInStaffEmail || "").toLowerCase().trim();
    });
    var evalPermissions = getRolePermissions(loggedInStaff ? loggedInStaff.Role_Type : "");
    if (!evalPermissions.canConductEvaluations) {
      return { success: false, error: "Permission denied: you are not authorized to save evaluations.", transactionId: txId };
    }

    var targetSpokeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_EVALUATIONS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_EVALUATIONS_ID;
    var ss = SpreadsheetApp.openById(targetSpokeId);
    var sheet = ss.getSheetByName(selectedSessionTab);
    
    if (!sheet) {
      return { success: false, error: "Target session tab not found.", transactionId: txId };
    }
    
    var coachEmail = Session.getActiveUser().getEmail() || playerData["Logged_Coach_Email"];
    playerData["Logged_Coach_Email"] = coachEmail;
    
    var currentHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var rowValues = currentHeaders.map(function(header) {
      return playerData[header] !== undefined ? playerData[header] : "";
    });
    
    // Inject live server timestamp into the Timestamp column
var timestampColIndex = currentHeaders.indexOf("Timestamp");
if (timestampColIndex !== -1) {
    rowValues[timestampColIndex] = Utilities.formatDate(new Date(), GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "HH:mm:ss");
}
sheet.appendRow(rowValues);
return { success: true, transactionId: txId };
  } catch (error) {
    return { success: false, error: error.toString(), transactionId: txId };
  }
}

function getActiveEvaluationSessions(isDemoMode, frameworkType) {
  try {
    var targetWarehouseId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_EVALUATIONS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_EVALUATIONS_ID;
    var ss = SpreadsheetApp.openById(targetWarehouseId);
    var typeLower = (frameworkType || "").toLowerCase();
    var hasTypeFilter = typeLower !== "";

    if (typeLower === 'custom') {
      var customTabs = ss.getSheets().filter(function(sh) {
        return sh.getName().indexOf('CUSTOM_') === 0;
      }).map(function(sh) { return sh.getName(); });
      return { success: true, tabs: customTabs };
    }

    var matchingTabs = ss.getSheets().filter(function(sh) {
      var name = sh.getName();
      if (name.indexOf('CUSTOM_') === 0) return false;

      // No type filter requested (e.g. main Performance Engine dropdown) — show every session.
      if (!hasTypeFilter) return true;

      var metadata = sh.getDeveloperMetadata();
      var storedType = null;
      for (var i = 0; i < metadata.length; i++) {
        if (metadata[i].getKey() === 'frameworkType') {
          storedType = metadata[i].getValue();
          break;
        }
      }

      // Sheets created before this fix have no tag — treat untagged sheets as visible everywhere
      if (!storedType) return true;

      return storedType === typeLower;
    }).map(function(sh) { return sh.getName(); });

    return { success: true, tabs: matchingTabs };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
function parseSheetToObjects(matrix) {
  var headers = matrix[0]; var list = [];
  for (var r = 1; r < matrix.length; r++) {
    var row = matrix[r]; var obj = {};
    for (var c = 0; c < headers.length; c++) { obj[headers[c]] = row[c]; }
    list.push(obj);
  }
  return list;
}

function parseColumnToFilteredArray(matrix, headerName) {
  var headers = matrix[0]; var colIdx = headers.indexOf(headerName);
  if (colIdx === -1) return [];
  var list = [];
  for (var r = 1; r < matrix.length; r++) { if (matrix[r][colIdx]) list.push(matrix[r][colIdx]); }
  return list;
}

// 🛡️ REUSABLE ECOSYSTEM IDENTITY & ACCESS MANAGEMENT BACKEND SERVICES

/**
 * Scans the centralized IAM ledger and extracts profile addresses authorized for the active script scope —
 * now also cross-checked against Staff_Registry so only currently Active staff can ever appear in the login list,
 * even if their IAM_Registry row is still sitting there from before.
 */
function fetchAuthorizedApplicationProfiles(appScopeKey, isDemoMode) {
  const vaultId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CONFIG_IAM_MASTER_ID : GLOBAL_SYSTEM_CONFIG.CONFIG_IAM_MASTER_ID;
  const sheet = SpreadsheetApp.openById(vaultId).getSheetByName("IAM_Registry");
  const data = sheet.getDataRange().getValues();

  var activeStaffEmails = {};
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var staffSheet = hubSS.getSheetByName("Staff_Registry");
    var staffData = staffSheet.getDataRange().getValues();
    var staffHeaders = staffData[0];
    var emailIdx = staffHeaders.indexOf("Email_Address");
    var statusIdx = staffHeaders.indexOf("Status");

    for (var s = 1; s < staffData.length; s++) {
      var staffEmailCell = String(staffData[s][emailIdx] || "").toLowerCase().trim();
      var staffStatusCell = String(staffData[s][statusIdx] || "").trim();
      if (staffEmailCell && staffStatusCell === "Active") {
        activeStaffEmails[staffEmailCell] = true;
      }
    }
  } catch (staffLookupError) {
    Logger.log("Staff_Registry cross-check failed: " + staffLookupError.toString());
  }

  let verifiedProfileListing = [];

  for (let i = 1; i < data.length; i++) {
    var emailCell   = String(data[i][0]).toLowerCase().trim();
    var statusCell  = String(data[i][1]).trim();
    var passwordCell = String(data[i][2]).trim();
    var approvedApps = String(data[i][3]).toLowerCase().trim();

        var isIamActive = (statusCell === "Active");
    var isScopeApproved = (appScopeKey === "any") || (approvedApps.indexOf(appScopeKey) !== -1);
    var isActiveStaffMember = !!activeStaffEmails[emailCell];

    if (isIamActive && isScopeApproved && isActiveStaffMember) {
      verifiedProfileListing.push({
        email: emailCell,
        hasPassword: (passwordCell !== "")
      });
    }
  }

  return verifiedProfileListing;
}

function commitNewUserPasswordCredential(targetEmail, plainPasswordString, isDemoMode) {
  const vaultId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CONFIG_IAM_MASTER_ID : GLOBAL_SYSTEM_CONFIG.CONFIG_IAM_MASTER_ID;
  const sheet = SpreadsheetApp.openById(vaultId).getSheetByName("IAM_Registry");
  const data = sheet.getDataRange().getValues();
  const searchEmail = targetEmail.toLowerCase().trim();

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).toLowerCase().trim() === searchEmail) {
      if (String(data[i][2]).trim() !== "") {
        return { isAuthenticated: false, errorMessage: "Security Breach: Profile credentials already initialized." };
      }
      sheet.getRange(i + 1, 3).setValue(hashPasswordString(plainPasswordString));
      sheet.getRange(i + 1, 5).setValue(new Date());
      SpreadsheetApp.flush();
      return { isAuthenticated: true, verifiedEmail: searchEmail };
    }
  }
  return { isAuthenticated: false, errorMessage: "Profile target matrix configuration failed lookup errors." };
}

function validateExistingUserCredentials(targetEmail, typedPasswordString, isDemoMode) {
  const vaultId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CONFIG_IAM_MASTER_ID : GLOBAL_SYSTEM_CONFIG.CONFIG_IAM_MASTER_ID;
  const sheet = SpreadsheetApp.openById(vaultId).getSheetByName("IAM_Registry");
  const data = sheet.getDataRange().getValues();
  const searchEmail = targetEmail.toLowerCase().trim();

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).toLowerCase().trim() === searchEmail) {
      var storedPassword = String(data[i][2]).trim();
      var accountStatus  = String(data[i][1]).trim();

      if (accountStatus !== "Active") {
        return { isAuthenticated: false, errorMessage: "Profile Status: Suspended. Contact System Administrator." };
      }
      var isHashedRow = storedPassword.indexOf("SHA256:") === 0;
      var passwordMatches = isHashedRow
        ? (storedPassword === hashPasswordString(typedPasswordString))
        : (storedPassword === typedPasswordString);

      if (passwordMatches) {
        // 🔒 Silent migration: if this row was still plain-text, upgrade it to a hash now
        if (!isHashedRow) {
          sheet.getRange(i + 1, 3).setValue(hashPasswordString(typedPasswordString));
        }
        sheet.getRange(i + 1, 5).setValue(new Date());
        SpreadsheetApp.flush();
        return { isAuthenticated: true, verifiedEmail: searchEmail };
      } else {
        return { isAuthenticated: false, errorMessage: "Authentication Failed: Incorrect entry string." };
      }
    }
  }
  return { isAuthenticated: false, errorMessage: "Profile handle mismatch error bounds." };
}
function submitStudentAttendance(records, isDemoMode) {
  try {
    var staffEmail = (records && records[0] && records[0].loggedBy) || "";
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var staffObjects = parseSheetToObjects(hubSS.getSheetByName("Staff_Registry").getDataRange().getValues());
    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === staffEmail.toLowerCase().trim();
    });
    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");
    if (!permissions.canTakeStudentAttendance) {
      return { success: false, error: "Permission denied: you are not authorized to take student attendance." };
    }

    var targetId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_ATTENDANCE_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_ATTENDANCE_ID;
    var ss = SpreadsheetApp.openById(targetId);
    var sheet = ss.getSheetByName("Student_Attendance_Log");
    
    if (!sheet) {
      return { success: false, error: "Student_Attendance_Log tab not found." };
    }
    
    var timestamp = Utilities.formatDate(new Date(), GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "yyyy-MM-dd HH:mm:ss");
    
    records.forEach(function(record) {
      var logId = "ATT_STU_" + new Date().getTime() + "_" + Math.floor(Math.random() * 1000);
      sheet.appendRow([
        logId,
        timestamp,
        record.centerId,
        record.batchId,
        record.studentId,
        record.status,
        record.loggedBy
      ]);
    });
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function submitStaffAttendance(data) {
  try {
    var targetId = data.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_ATTENDANCE_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_ATTENDANCE_ID;
    var hubTargetId = data.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var ss = SpreadsheetApp.openById(targetId);
    var sheet = ss.getSheetByName("Staff_Attendance_Log");
    
    if (!sheet) {
      return { success: false, error: "Staff_Attendance_Log tab not found." };
    }

    var fullName = data.email;
    var roleType = "";
    var assignedCenterId = "";
    try {
      var hubSS = SpreadsheetApp.openById(hubTargetId);
      var staffSheet = hubSS.getSheetByName("Staff_Registry");
      var staffData = staffSheet.getDataRange().getValues();
      var headers = staffData[0];
      var emailIdx = headers.indexOf("Email_Address");
      var nameIdx = headers.indexOf("Full_Name");
      var roleIdx = headers.indexOf("Role_Type");
      var centerIdx = headers.indexOf("Assigned_Center_ID");
      
      for (var i = 1; i < staffData.length; i++) {
        if (staffData[i][emailIdx] && staffData[i][emailIdx].toString().toLowerCase().trim() === data.email.toLowerCase().trim()) {
          fullName = staffData[i][nameIdx] || data.email;
          roleType = staffData[i][roleIdx] || "";
          assignedCenterId = staffData[i][centerIdx] || "";
          break;
        }
      }
    } catch(lookupError) {
      fullName = data.email;
    }

    

    // 🛡️ 500m geofence — server-side final authority. Skipped for Manual_Retro entries
    // (those are backfilled by an admin, not a live GPS check-in).
    if (data.actionType !== "Manual_Retro") {
     var geoCheck = validateCoachLocation(assignedCenterId, data.latitude, data.longitude, data.isDemoMode);
      if (!geoCheck.allowed) {
        return { success: false, error: geoCheck.reason || "Location verification failed.", geofenceRejected: true, distanceMeters: geoCheck.distanceMeters };
      }
    }

    var logId = "ATT_STF_" + new Date().getTime() + "_" + Math.floor(Math.random() * 1000);
    var timestamp = Utilities.formatDate(new Date(), GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "yyyy-MM-dd HH:mm:ss");
    
    var locationFlag = "Audit_Required";
    if (data.actionType === "Manual_Retro") {
      locationFlag = "Manual_Retro";
    } else if (geoCheck && geoCheck.exempt) {
      locationFlag = "Center_Exempt_ALL";
    } else if (geoCheck && geoCheck.allowed && geoCheck.distanceMeters !== undefined) {
      locationFlag = "Geofence_Verified_" + geoCheck.distanceMeters + "m";
    } else if (data.city !== "Unknown" && data.city !== "Manual") {
      locationFlag = "Regional_Match";
    }
    var displayLocation = data.locationName ? data.locationName : (data.region ? data.city + ", " + data.region : data.city);
    var attendanceDate = data.retroDate || Utilities.formatDate(new Date(), GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "yyyy-MM-dd");

    var liveLocationLink = "";
    if (data.latitude && data.longitude) {
      liveLocationLink = "https://www.google.com/maps?q=" + data.latitude + "," + data.longitude;
    }

    var loggedCenterId = (geoCheck && geoCheck.centerId) ? geoCheck.centerId : assignedCenterId;

   sheet.appendRow([
      logId,
      data.email,
      fullName,
      roleType,
      attendanceDate,
      timestamp,
      data.actionType,
      data.ip,
      data.isp || "",
      loggedCenterId,
      displayLocation,
      locationFlag,
      liveLocationLink
      
    ]);
      
 
    return { success: true, geofence: geoCheck };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
// ========================================================================
// 💳 SUBSCRIPTION FINANCIALS — BILLING LEDGER ENGINE
// ========================================================================

/**
 * Loads all data needed for the Billing Dashboard in one call:
 * students (from Core Hub), fee configs, discounts, leaves, invoices (from Spoke_Financials)
 */
function getBillingDashboardContext(isDemoMode, staffEmail) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var currentUserEmail = staffEmail || Session.getActiveUser().getEmail();

    var hubSS = SpreadsheetApp.openById(hubId);
    var financeSS = SpreadsheetApp.openById(financeId);
    var rosterValues = hubSS.getSheetByName("Academy_Roster").getDataRange().getValues();
    var facilityValues = hubSS.getSheetByName("Facilities_Matrix").getDataRange().getValues();
    var batchValues = hubSS.getSheetByName("Batches_Registry").getDataRange().getValues();

    var feeConfigValues = financeSS.getSheetByName("Fee_Configuration_Matrix").getDataRange().getValues();
    var discountValues = financeSS.getSheetByName("Discount_Registry").getDataRange().getValues();
    var leaveValues = financeSS.getSheetByName("Approved_Leave_Registry").getDataRange().getValues();
    var invoiceValues = financeSS.getSheetByName("Billing_Ledger_Invoices").getDataRange().getValues();

    var staffValues2 = hubSS.getSheetByName("Staff_Registry").getDataRange().getValues();
    var staffObjects = parseSheetToObjects(staffValues2);
    var currentStaff = staffObjects.find(function(s) {
        return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === currentUserEmail.toLowerCase().trim();
    });
    var rolePermissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");

    return JSON.parse(JSON.stringify({
        success: true,
        students: parseSheetToObjects(rosterValues),
        facilities: parseSheetToObjects(facilityValues),
        batches: parseSheetToObjects(batchValues),
        feeConfigs: parseSheetToObjects(feeConfigValues),
        discounts: parseSheetToObjects(discountValues),
        leaves: parseSheetToObjects(leaveValues),
        invoices: parseSheetToObjects(invoiceValues),
        isAdmin: rolePermissions.isAdmin,
        permissions: rolePermissions
    }));
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * THE ANNIVERSARY / INTERVAL ENGINE + SLIDING MILESTONE ENGINE
 * Computes the billing cycle end date using exact day-count math,
 * then extends it by any approved leave days logged for the student.
 */
function computeAdjustedCycleEndDate(startDateStr, intervalDays, studentId, allLeaves, priorInvoices) {
  var startDate = new Date(startDateStr);

  // Base Anniversary Date = start + interval days (exact day-count, no month rules)
  var baseEndDate = new Date(startDate.getTime());
  baseEndDate.setDate(baseEndDate.getDate() + Number(intervalDays));

  // Find this student's most recent prior invoice's cycle end date, if any.
  // Only leave that ENDED AFTER that date counts here — leave already used to
  // adjust a previous invoice's due date must never be counted again.
  var mostRecentCycleEnd = null;
  (priorInvoices || []).forEach(function(inv) {
    if (String(inv.Student_ID) !== String(studentId)) return;
    var endDate = new Date(inv.Billing_Cycle_End_Date);
    if (!isNaN(endDate.getTime()) && (!mostRecentCycleEnd || endDate > mostRecentCycleEnd)) {
      mostRecentCycleEnd = endDate;
    }
  });

  // Sliding Milestone Engine: sum only "new" Approved leave days for this student
  var totalApprovedBreakDays = 0;
  allLeaves.forEach(function(lv) {
    if (String(lv.Student_ID) !== String(studentId) || String(lv.Approval_Status) !== "Approved") return;
    var leaveEnd = new Date(lv.Break_End_Date);
    if (isNaN(leaveEnd.getTime())) return;
    if (mostRecentCycleEnd && leaveEnd <= mostRecentCycleEnd) return; // already counted previously
    totalApprovedBreakDays += Number(lv.Total_Break_Days) || 0;
  });

  var adjustedEndDate = new Date(baseEndDate.getTime());
  adjustedEndDate.setDate(adjustedEndDate.getDate() + totalApprovedBreakDays);

  return {
    baseEndDate: baseEndDate,
    adjustedEndDate: adjustedEndDate,
    totalApprovedBreakDays: totalApprovedBreakDays
  };
}

/**
 * Generates a new invoice row in Billing_Ledger_Invoices.
 * payload: { studentId, configId, discountId, billingCycleStartDate, staffEmail, isDemoMode }
 */
function generateNewInvoice(payload) {
  try {
    var hubIdCheck = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSSCheck = SpreadsheetApp.openById(hubIdCheck);
    var staffSheetCheck = hubSSCheck.getSheetByName("Staff_Registry");
    var staffDataCheck = parseSheetToObjects(staffSheetCheck.getDataRange().getValues());
    var callerStaff = staffDataCheck.find(function(s) {
        return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (payload.staffEmail || "").toLowerCase().trim();
    });
    var callerPermissions = getRolePermissions(callerStaff ? callerStaff.Role_Type : "");
    if (!callerPermissions.canGenerateInvoice) {
      return { success: false, error: "Permission denied: you are not authorized to generate invoices." };
    }

    var financeId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);

    var feeConfigSheet = financeSS.getSheetByName("Fee_Configuration_Matrix");
    var feeConfigs = parseSheetToObjects(feeConfigSheet.getDataRange().getValues());
    var config = feeConfigs.find(function(c) { return String(c.Config_ID) === String(payload.configId); });
    if (!config) return { success: false, error: "Fee configuration not found." };

    var discountSheet = financeSS.getSheetByName("Discount_Registry");
    var discounts = parseSheetToObjects(discountSheet.getDataRange().getValues());
    var discount = payload.discountId ? discounts.find(function(d) { return String(d.Discount_ID) === String(payload.discountId); }) : null;

    var leaveSheet = financeSS.getSheetByName("Approved_Leave_Registry");
    var allLeaves = parseSheetToObjects(leaveSheet.getDataRange().getValues());

    var invoiceSheet = financeSS.getSheetByName("Billing_Ledger_Invoices");
    var allPriorInvoices = parseSheetToObjects(invoiceSheet.getDataRange().getValues());

    var baseAmount = Number(config.Base_Fee_Amount) || 0;
    var discountPct = discount ? (Number(discount.Discount_Percentage) || 0) : 0;
        var netAmount = Math.round((baseAmount * (1 - discountPct / 100)) * 100) / 100;

    // One-time fees (optional per invoice). Amounts always come from the Fee Config, never from the browser.
    var registrationFee = payload.includeRegistrationFee ? (Number(config.Registration_Fee_Amount) || 0) : 0;
    var kitFee = payload.includeKitFee ? (Number(config.Kit_Fee_Amount) || 0) : 0;
    var totalDue = Math.round((netAmount + registrationFee + kitFee) * 100) / 100;

    var invoiceHeaders = invoiceSheet.getRange(1, 1, 1, invoiceSheet.getLastColumn()).getValues()[0];
    var regFeeColIdx = invoiceHeaders.indexOf("Registration_Fee_Amount");
    var kitFeeColIdx = invoiceHeaders.indexOf("Kit_Fee_Amount");
    if ((payload.includeRegistrationFee || payload.includeKitFee) && (regFeeColIdx === -1 || kitFeeColIdx === -1)) {
      return { success: false, error: "Billing_Ledger_Invoices is missing the 'Registration_Fee_Amount' and/or 'Kit_Fee_Amount' column headers. Add them before charging one-time fees." };
    }

    var cycleCalc = computeAdjustedCycleEndDate(
      payload.billingCycleStartDate,
      config.Billing_Interval_Days,
      payload.studentId,
      allLeaves,
      allPriorInvoices
    );

    var tz = GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE;
    var invoiceId = "INV-" + new Date().getTime();

    var row = [
      invoiceId,
      payload.studentId,
      Utilities.formatDate(new Date(payload.billingCycleStartDate), tz, "yyyy-MM-dd"),
      Utilities.formatDate(cycleCalc.adjustedEndDate, tz, "yyyy-MM-dd"),
      baseAmount,
      discount ? discount.Discount_ID : "",
      netAmount,
      0,
      "None",
      totalDue,
      0,
      "Unpaid",
      "",
      "",
      "",
      payload.staffEmail || "",
      ""
    ];

    invoiceSheet.appendRow(row);

    // Record the one-time fee breakdown by header name, so column order never matters
    if (regFeeColIdx !== -1 && kitFeeColIdx !== -1) {
      var newRowNum = invoiceSheet.getLastRow();
      invoiceSheet.getRange(newRowNum, regFeeColIdx + 1).setValue(registrationFee);
      invoiceSheet.getRange(newRowNum, kitFeeColIdx + 1).setValue(kitFee);
    }

    return {
      success: true,
      invoiceId: invoiceId,
      netAmount: netAmount,
      totalDue: totalDue,
      registrationFee: registrationFee,
      kitFee: kitFee,
      adjustedDueDate: Utilities.formatDate(cycleCalc.adjustedEndDate, tz, "yyyy-MM-dd"),
      leaveDaysApplied: cycleCalc.totalApprovedBreakDays
    };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Records a payment against an existing invoice and recalculates status.
 * paymentData: { invoiceId, amountPaid, paymentMode, transactionRef, staffEmail, isDemoMode }
 */
function markInvoicePayment(paymentData) {
  try {
    var financeId = paymentData.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Billing_Ledger_Invoices");
    var data = sheet.getDataRange().getValues();
    var headers = data[0];

    var idIdx = headers.indexOf("Invoice_ID");
    var totalDueIdx = headers.indexOf("Total_Due");
    var amountPaidIdx = headers.indexOf("Amount_Paid");
    var statusIdx = headers.indexOf("Payment_Status");
    var payDateIdx = headers.indexOf("Payment_Date");
    var payModeIdx = headers.indexOf("Payment_Mode");
    var txRefIdx = headers.indexOf("Transaction_Reference_No");
    var staffIdx = headers.indexOf("Logged_By_Staff_ID");

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(paymentData.invoiceId)) {
        var totalDue = Number(data[r][totalDueIdx]) || 0;
        var previouslyPaid = Number(data[r][amountPaidIdx]) || 0;
        var newAmountPaid = previouslyPaid + (Number(paymentData.amountPaid) || 0);

        var newStatus = "Unpaid";
        if (newAmountPaid >= totalDue && totalDue > 0) newStatus = "Fully_Paid";
        else if (newAmountPaid > 0) newStatus = "Partially_Paid";

        var tz = GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE;
        var rowNum = r + 1;

        sheet.getRange(rowNum, amountPaidIdx + 1).setValue(newAmountPaid);
        sheet.getRange(rowNum, statusIdx + 1).setValue(newStatus);
        sheet.getRange(rowNum, payDateIdx + 1).setValue(Utilities.formatDate(new Date(), tz, "yyyy-MM-dd"));
        sheet.getRange(rowNum, payModeIdx + 1).setValue(paymentData.paymentMode || "");
        sheet.getRange(rowNum, txRefIdx + 1).setValue(paymentData.transactionRef || "");
        sheet.getRange(rowNum, staffIdx + 1).setValue(paymentData.staffEmail || "");

        return { success: true, newStatus: newStatus, newAmountPaid: newAmountPaid, totalDue: totalDue };
      }
    }

    return { success: false, error: "Invoice not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
// ========================================================================
// 👥 ONBOARDING PIPELINE — PUBLIC REGISTRATION ENGINE
// ========================================================================

/**
 * Public, no-auth context for the registration form: just centers + batches.
 */
function getPublicOnboardingContext(isDemoMode) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var facilityValues = hubSS.getSheetByName("Facilities_Matrix").getDataRange().getValues();
    var batchValues = hubSS.getSheetByName("Batches_Registry").getDataRange().getValues();

    return JSON.parse(JSON.stringify({
      success: true,
      facilities: parseSheetToObjects(facilityValues),
      batches: parseSheetToObjects(batchValues)
    }));
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Writes a new application row to Onboarding_Pipeline.
 * formData: { centerId, batchId, firstName, lastName, dob, parentName, parentEmail,
 *             parentPhone, kitShirt, kitShorts, medicalAlerts, paymentStrategy }
 */
function submitOnboardingApplication(formData) {
  try {
    var financeId = formData.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Onboarding_Pipeline");
    if (!sheet) return { success: false, error: "Onboarding_Pipeline tab not found." };

    var tz = GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE;
    var applicationId = "APP-" + new Date().getTime();
    var timestamp = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd HH:mm:ss");

    var row = [
      applicationId,                          // Application_ID
      timestamp,                              // Submission_Timestamp
      formData.centerId || "",                // Target_Center_ID
      formData.batchId || "",                 // Target_Batch_ID
      formData.firstName || "",                // Player_First_Name
      formData.lastName || "",                 // Player_Last_Name
      formData.dob || "",                      // Player_DOB
      formData.parentName || "",                // Parent_Name
      formData.parentEmail || "",               // Parent_Email
      formData.parentPhone || "",               // Parent_Phone
      formData.kitShirt || "",                 // Kit_Shirt
      formData.kitShorts || "",                 // Kit_Shorts
      formData.medicalAlerts || "None",          // Medical_Alert_Flags
      formData.paymentStrategy || "Pay_Later",   // Selected_Payment_Strategy
      "",                                        // Transaction_Reference_Token
      "Pending_Review",                          // Review_Status
      "",                                         // Processed_By_Staff_ID
      formData.preferredJoiningDate || ""        // Preferred_Joining_Date
    ];

    sheet.appendRow(row);

    // ✉️ Confirmation email to the parent (failure here never blocks the registration)
    sendParentApplicationEmail({
      Application_ID: applicationId,
      Player_First_Name: formData.firstName,
      Player_Last_Name: formData.lastName,
      Parent_Name: formData.parentName,
      Parent_Email: formData.parentEmail,
      Target_Center_ID: formData.centerId,
      Target_Batch_ID: formData.batchId,
      Selected_Payment_Strategy: formData.paymentStrategy,
      Preferred_Joining_Date: formData.preferredJoiningDate
    }, "received", !!formData.isDemoMode);

    return { success: true, applicationId: applicationId };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
function getOnboardingApplications(isDemoMode) {
  try {
    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Onboarding_Pipeline");
    if (!sheet) return { success: false, error: "Onboarding_Pipeline tab not found." };
    var data = parseSheetToObjects(sheet.getDataRange().getValues());
    data.reverse();
    return JSON.parse(JSON.stringify({ success: true, applications: data }));
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
//get the screenshot of the payment
/**
 * Writes a clickable link to the uploaded payment screenshot into the
 * Transaction_Reference_Token column of the matching Onboarding_Pipeline row.
 */
function attachPaymentProofLink(applicationId, fileUrl, isDemoMode) {
  try {
    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Onboarding_Pipeline");
    if (!sheet) return { success: false, error: "Onboarding_Pipeline tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Application_ID");
    var tokenIdx = headers.indexOf("Transaction_Reference_Token");
    if (idIdx === -1 || tokenIdx === -1) return { success: false, error: "Required columns not found." };

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(applicationId)) {
        sheet.getRange(r + 1, tokenIdx + 1).setFormula('=HYPERLINK("' + fileUrl + '", "View Payment Screenshot")');
        return { success: true };
      }
    }
    return { success: false, error: "Application not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
function updateApplicationStatus(applicationId, newStatus, staffEmail, isDemoMode) {
  try {
    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Onboarding_Pipeline");
    if (!sheet) return { success: false, error: "Onboarding_Pipeline tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Application_ID");
    var statusIdx = headers.indexOf("Review_Status");
    var staffIdx = headers.indexOf("Processed_By_Staff_ID");

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(applicationId)) {
        var previousStatus = String(data[r][statusIdx] || "");
        var appForEmail = {};
        headers.forEach(function(h, i) { appForEmail[h] = data[r][i]; });

        sheet.getRange(r + 1, statusIdx + 1).setValue(newStatus);
        sheet.getRange(r + 1, staffIdx + 1).setValue(staffEmail);

        // Only email the parent when the status actually changed (no duplicate emails)
        var statusChanged = previousStatus !== String(newStatus);

        if (newStatus === "Approved") {
          var promotionResult = promoteApplicationToStudent(applicationId, staffEmail, isDemoMode);
          if (!promotionResult.success) {
            return { success: true, warning: "Status updated, but failed to create student profile: " + promotionResult.error };
          }
          if (statusChanged) {
            sendParentApplicationEmail(appForEmail, "approved", isDemoMode, { studentId: promotionResult.newStudentId });
          }
          return { success: true, newStudentId: promotionResult.newStudentId };
        }

        if (statusChanged && (newStatus === "Rejected" || newStatus === "Waitlisted")) {
          sendParentApplicationEmail(appForEmail, String(newStatus).toLowerCase(), isDemoMode);
        }

        return { success: true };
      }
    }
    return { success: false, error: "Application not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
//delete the document 
function deleteEntityDocument(fileId, staffEmail, isDemoMode) {
  try {
    try {
      var file = DriveApp.getFileById(fileId);
      file.setTrashed(true);
    } catch (fileErr) {
      // Continue even if the Drive file is already missing
    }

    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Document_Vault_Registry");
    if (!sheet) return { success: false, error: "Document_Vault_Registry tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var fileIdIdx = headers.indexOf("Google_Drive_File_ID");
    if (fileIdIdx === -1) return { success: false, error: "Google_Drive_File_ID column not found in sheet." };

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][fileIdIdx]) === String(fileId)) {
        sheet.deleteRow(r + 1);
        return { success: true };
      }
    }

    return { success: false, error: "Document record not found in registry." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
//delete onboadung
/**
 * Permanently deletes an application row from Onboarding_Pipeline.
 * Does NOT delete any student record that may have been created if the
 * application was previously Approved — that's a separate, deliberate action.
 * Admin/Administrative_Manager only.
 */
function deleteApplication(applicationId, staffEmail, isDemoMode) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var staffSheet = hubSS.getSheetByName("Staff_Registry");
    var staffObjects = parseSheetToObjects(staffSheet.getDataRange().getValues());
    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (staffEmail || "").toLowerCase().trim();
    });
    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");

    if (!permissions.canManageApplications) {
      return { success: false, error: "You do not have permission to delete applications." };
    }

    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Onboarding_Pipeline");
    if (!sheet) return { success: false, error: "Onboarding_Pipeline tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Application_ID");
    if (idIdx === -1) return { success: false, error: "Application_ID column not found." };

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(applicationId)) {
        sheet.deleteRow(r + 1);
        return { success: true };
      }
    }

    return { success: false, error: "Application not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
/**
 * Generates the next sequential Academy Roster Student_ID (e.g. ACA-001, ACA-002...)
 */
function generateNextStudentId(existingStudents) {
  var maxNum = 0;
  existingStudents.forEach(function(s) {
    var match = String(s.Student_ID || "").match(/ACA-(\d+)/);
    if (match) {
      var num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  });
  var nextNum = maxNum + 1;
  var padded = ("000" + nextNum).slice(-3);
  return "ACA-" + padded;
}

/**
 * Promotes an approved onboarding application into a real Academy_Roster student.
 * Called automatically when an application's status is set to "Approved".
 */
function promoteApplicationToStudent(applicationId, staffEmail, isDemoMode) {
  try {
    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var onboardingSheet = financeSS.getSheetByName("Onboarding_Pipeline");
    var applications = parseSheetToObjects(onboardingSheet.getDataRange().getValues());
    var app = applications.find(function(a) { return String(a.Application_ID) === String(applicationId); });

    if (!app) return { success: false, error: "Application not found for promotion." };

    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var rosterSheet = hubSS.getSheetByName("Academy_Roster");
    var existingStudents = parseSheetToObjects(rosterSheet.getDataRange().getValues());

    // Safety check: avoid creating a duplicate if this application was already promoted before
    var alreadyExists = existingStudents.some(function(s) {
      return s.Parent_Email === app.Parent_Email &&
             s.First_Name === app.Player_First_Name &&
             s.Last_Name === app.Player_Last_Name;
    });
    if (alreadyExists) {
      return { success: true, alreadyPromoted: true };
    }

    var newStudentId = generateNextStudentId(existingStudents);
    var tz = GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE;

    var row = [
      newStudentId,                                                    // Student_ID
      app.Player_First_Name || "",                                     // First_Name
      app.Player_Last_Name || "",                                      // Last_Name
      app.Player_DOB || "",                                            // DOB
      app.Parent_Name || "",                                           // Parent_Name
      app.Parent_Email || "",                                          // Parent_Email
      app.Parent_Phone || "",                                          // Parent_Phone
      app.Target_Center_ID || "",                                      // Academy_Center_ID
      app.Target_Batch_ID || "",                                       // Academy_Batch_ID
      app.Kit_Shirt || "",                                             // Kit_Size_Shirt
      app.Kit_Shorts || "",                                            // Kit_Size_Shorts
      app.Medical_Alert_Flags || "None",                               // Medical_Alert_Flags
      Utilities.formatDate(new Date(), tz, "yyyy-MM-dd"),              // Onboarding_Date
      "Active"                                                         // Status
    ];

    rosterSheet.appendRow(row);

    return { success: true, newStudentId: newStudentId };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
//update the student details
function updateApplicationDetails(payload) {
  try {
    var financeId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Onboarding_Pipeline");
    if (!sheet) return { success: false, error: "Onboarding_Pipeline tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Application_ID");
    var firstNameIdx = headers.indexOf("Player_First_Name");
    var lastNameIdx = headers.indexOf("Player_Last_Name");
    var centerIdx = headers.indexOf("Target_Center_ID");
    var batchIdx = headers.indexOf("Target_Batch_ID");
    var parentNameIdx = headers.indexOf("Parent_Name");
    var parentEmailIdx = headers.indexOf("Parent_Email");
    var parentPhoneIdx = headers.indexOf("Parent_Phone");
    var kitShirtIdx = headers.indexOf("Kit_Shirt");
    var kitShortsIdx = headers.indexOf("Kit_Shorts");
    var medicalIdx = headers.indexOf("Medical_Alert_Flags");
    var joiningDateIdx = headers.indexOf("Preferred_Joining_Date");

    var matchedApp = null;

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(payload.applicationId)) {
        var rowNum = r + 1;
        if (firstNameIdx !== -1) sheet.getRange(rowNum, firstNameIdx + 1).setValue(payload.firstName || "");
        if (lastNameIdx !== -1) sheet.getRange(rowNum, lastNameIdx + 1).setValue(payload.lastName || "");
        if (centerIdx !== -1) sheet.getRange(rowNum, centerIdx + 1).setValue(payload.centerId || "");
        if (batchIdx !== -1) sheet.getRange(rowNum, batchIdx + 1).setValue(payload.batchId || "");
        if (parentNameIdx !== -1) sheet.getRange(rowNum, parentNameIdx + 1).setValue(payload.parentName || "");
        if (parentEmailIdx !== -1) sheet.getRange(rowNum, parentEmailIdx + 1).setValue(payload.parentEmail || "");
        if (parentPhoneIdx !== -1) sheet.getRange(rowNum, parentPhoneIdx + 1).setValue(payload.parentPhone || "");
        if (kitShirtIdx !== -1) sheet.getRange(rowNum, kitShirtIdx + 1).setValue(payload.kitShirt || "");
        if (kitShortsIdx !== -1) sheet.getRange(rowNum, kitShortsIdx + 1).setValue(payload.kitShorts || "");
        if (medicalIdx !== -1) sheet.getRange(rowNum, medicalIdx + 1).setValue(payload.medicalAlerts || "None");

        matchedApp = data[r];
        break;
      }
    }

    if (!matchedApp) return { success: false, error: "Application not found." };

    // 🌟 Also sync the corresponding Academy_Roster row, if this application was already promoted to a student
    try {
      var hubId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
      var hubSS = SpreadsheetApp.openById(hubId);
      var rosterSheet = hubSS.getSheetByName("Academy_Roster");
      var rosterData = rosterSheet.getDataRange().getValues();
      var rosterHeaders = rosterData[0];

      var rFirstIdx = rosterHeaders.indexOf("First_Name");
      var rLastIdx = rosterHeaders.indexOf("Last_Name");
      var rParentEmailIdx = rosterHeaders.indexOf("Parent_Email");
      var rParentNameIdx = rosterHeaders.indexOf("Parent_Name");
      var rParentPhoneIdx = rosterHeaders.indexOf("Parent_Phone");
      var rCenterIdx = rosterHeaders.indexOf("Academy_Center_ID");
      var rBatchIdx = rosterHeaders.indexOf("Academy_Batch_ID");
      var rKitShirtIdx = rosterHeaders.indexOf("Kit_Size_Shirt");
      var rKitShortsIdx = rosterHeaders.indexOf("Kit_Size_Shorts");
      var rMedicalIdx = rosterHeaders.indexOf("Medical_Alert_Flags");

      // Match roster row by original parent email (stable identifier across both sheets)
      var originalParentEmail = matchedApp[parentEmailIdx];

      for (var rr = 1; rr < rosterData.length; rr++) {
        if (String(rosterData[rr][rParentEmailIdx]).toLowerCase().trim() === String(originalParentEmail).toLowerCase().trim()) {
          var rosterRowNum = rr + 1;
          if (rFirstIdx !== -1) rosterSheet.getRange(rosterRowNum, rFirstIdx + 1).setValue(payload.firstName || "");
          if (rLastIdx !== -1) rosterSheet.getRange(rosterRowNum, rLastIdx + 1).setValue(payload.lastName || "");
          if (rParentNameIdx !== -1) rosterSheet.getRange(rosterRowNum, rParentNameIdx + 1).setValue(payload.parentName || "");
          if (rParentEmailIdx !== -1) rosterSheet.getRange(rosterRowNum, rParentEmailIdx + 1).setValue(payload.parentEmail || "");
          if (rParentPhoneIdx !== -1) rosterSheet.getRange(rosterRowNum, rParentPhoneIdx + 1).setValue(payload.parentPhone || "");
          if (rCenterIdx !== -1) rosterSheet.getRange(rosterRowNum, rCenterIdx + 1).setValue(payload.centerId || "");
          if (rBatchIdx !== -1) rosterSheet.getRange(rosterRowNum, rBatchIdx + 1).setValue(payload.batchId || "");
          if (rKitShirtIdx !== -1) rosterSheet.getRange(rosterRowNum, rKitShirtIdx + 1).setValue(payload.kitShirt || "");
          if (rKitShortsIdx !== -1) rosterSheet.getRange(rosterRowNum, rKitShortsIdx + 1).setValue(payload.kitShorts || "");
          if (rMedicalIdx !== -1) rosterSheet.getRange(rosterRowNum, rMedicalIdx + 1).setValue(payload.medicalAlerts || "None");
          break;
        }
      }
    } catch (rosterSyncError) {
      // Roster sync failing shouldn't block the application update itself — log and continue
      Logger.log("Roster sync failed: " + rosterSyncError.toString());
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
//verification of the documnets

function updateDocumentVerificationStatus(fileId, newStatus, staffEmail, isAdmin, isDemoMode) {
  try {
    if (!isAdmin) {
      return { success: false, error: "Only Admin Directors can verify documents." };
    }

    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Document_Vault_Registry");
    if (!sheet) return { success: false, error: "Document_Vault_Registry tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var fileIdIdx = headers.indexOf("Google_Drive_File_ID");
    var statusIdx = headers.indexOf("Verification_Status");
    if (fileIdIdx === -1 || statusIdx === -1) return { success: false, error: "Required columns not found." };

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][fileIdIdx]) === String(fileId)) {
        sheet.getRange(r + 1, statusIdx + 1).setValue(newStatus);
        return { success: true, newStatus: newStatus };
      }
    }

    return { success: false, error: "Document record not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
// ========================================================================
// 🏖️ APPROVED LEAVE REGISTRY — SLIDING MILESTONE ENGINE UI


/**
 * Submits a new leave request with Approval_Status = "Pending".
 * payload: { studentId, breakStartDate, breakEndDate, leaveReason, staffEmail }
 */
function submitLeaveRequest(payload) {
  try {
    var financeId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Approved_Leave_Registry");
    if (!sheet) return { success: false, error: "Approved_Leave_Registry tab not found." };

    var start = new Date(payload.breakStartDate);
    var end = new Date(payload.breakEndDate);
    if (end < start) return { success: false, error: "End date cannot be before start date." };

    var totalDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    var tz = GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE;
    var leaveId = "LV-" + new Date().getTime();

    var row = [
      leaveId,
      payload.studentId,
      Utilities.formatDate(start, tz, "yyyy-MM-dd"),
      Utilities.formatDate(end, tz, "yyyy-MM-dd"),
      totalDays,
      payload.leaveReason || "",
      "Pending",
      payload.staffEmail || ""
    ];

    sheet.appendRow(row);

    return { success: true, leaveId: leaveId, totalDays: totalDays };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Approves or rejects a pending leave request.
 */
function updateLeaveStatus(leaveId, newStatus, staffEmail, isDemoMode) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var staffSheet = hubSS.getSheetByName("Staff_Registry");
    var staffObjects = parseSheetToObjects(staffSheet.getDataRange().getValues());
    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (staffEmail || "").toLowerCase().trim();
    });
    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");

    if (!permissions.canApproveLeave) {
      return { success: false, error: "Permission denied: you are not authorized to approve or reject leave requests." };
    }

    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Approved_Leave_Registry");
    if (!sheet) return { success: false, error: "Approved_Leave_Registry tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Leave_ID");
    var statusIdx = headers.indexOf("Approval_Status");
    var staffIdx = headers.indexOf("Authorized_By_Staff_ID");

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(leaveId)) {
        sheet.getRange(r + 1, statusIdx + 1).setValue(newStatus);
        sheet.getRange(r + 1, staffIdx + 1).setValue(staffEmail);
        return { success: true };
      }
    }
    return { success: false, error: "Leave request not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function getLeaveRequests(isDemoMode) {
  try {
    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Approved_Leave_Registry");
    if (!sheet) return { success: false, error: "Approved_Leave_Registry tab not found." };

    var data = parseSheetToObjects(sheet.getDataRange().getValues());
    data.reverse();
    return JSON.parse(JSON.stringify({ success: true, leaves: data }));
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
function getOrCreateSubfolder(parentFolder, subfolderName) {
  var folders = parentFolder.getFoldersByName(subfolderName);
  if (folders.hasNext()) {
    return folders.next();
  } else {
    return parentFolder.createFolder(subfolderName);
  }
}
/**
 * Uploads a document to the correct nested Drive path:
 * Master Academy Vault > Center Folder > Player Folder > file
 * File permissions are left as Owner-only (Master Admin identity) —
 * NOT shared publicly, per design Section 2.3.
 *
 * payload: { entityId, playerName, centerName, documentType, base64Data, mimeType, fileName }
 */
function uploadEntityDocument(payload) {
  try {
    var rootFolder = DriveApp.getFolderById(GLOBAL_SYSTEM_CONFIG.VAULT_ROOT_FOLDER_ID);

    var centerName = payload.centerName || "Unassigned_Center";
    var centerFolder = getOrCreateSubfolder(rootFolder, centerName);

    var safePlayerFolderName = (payload.entityId + "_" + (payload.playerName || "Unknown")).replace(/[\\/:*?"<>|]/g, "_");
    var playerFolder = getOrCreateSubfolder(centerFolder, safePlayerFolderName);

    var blob = Utilities.newBlob(
      Utilities.base64Decode(payload.base64Data),
      payload.mimeType,
      payload.documentType + "_" + payload.fileName
    );

    var file = playerFolder.createFile(blob);

    var financeId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Document_Vault_Registry");
    if (!sheet) return { success: false, error: "Document_Vault_Registry tab not found." };

    var tz = GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE;
    var docId = "DOC-" + new Date().getTime();
    var secureRef = "internal://" + file.getId();

    sheet.appendRow([
      docId,
      payload.entityId,
      payload.documentType,
      file.getId(),
      secureRef,
      "Unverified",
      Utilities.formatDate(new Date(), tz, "yyyy-MM-dd HH:mm:ss")
    ]);

    return { success: true, docId: docId, fileId: file.getId(), fileUrl: file.getUrl() };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
/**
 * Securely serves a document's content to an AUTHORIZED STAFF MEMBER ONLY,
 * for viewing inside the Admin Verification Panel. The file itself is never
 * made public — this function runs under the Master Admin script identity
 * (Execute as: Me) and returns the bytes directly to the authenticated
 * staff session that requested it.
 *
 * payload: { fileId, requestingStaffEmail }
 */
function getSecureDocumentView(payload) {
  try {
    if (!payload.requestingStaffEmail) {
      return { success: false, error: "Unauthorized: no staff identity on request." };
    }

    var file = DriveApp.getFileById(payload.fileId);
    var blob = file.getBlob();
    var base64Data = Utilities.base64Encode(blob.getBytes());

    return {
      success: true,
      base64Data: base64Data,
      mimeType: blob.getContentType(),
      fileName: file.getName()
    };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
/**
 * Fetches all uploaded documents tied to a given entity (e.g. an Application_ID),
 * for display in the Admin Verification Panel.
 */
function getDocumentsForEntity(entityId, isDemoMode) {
  try {
    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Document_Vault_Registry");
    if (!sheet) return { success: false, error: "Document_Vault_Registry tab not found." };

    var allDocs = parseSheetToObjects(sheet.getDataRange().getValues());
    var matchingDocs = allDocs.filter(function(d) {
      return String(d.Entity_ID) === String(entityId);
    });

    return JSON.parse(JSON.stringify({ success: true, documents: matchingDocs }));
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
function saveFeeConfiguration(payload) {
  try {
    var hubIdCheck = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSSCheck = SpreadsheetApp.openById(hubIdCheck);
    var staffDataCheck = parseSheetToObjects(hubSSCheck.getSheetByName("Staff_Registry").getDataRange().getValues());
    var callerStaff = staffDataCheck.find(function(s) {
        return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (payload.staffEmail || "").toLowerCase().trim();
    });
    var callerPermissions = getRolePermissions(callerStaff ? callerStaff.Role_Type : "");
    if (!callerPermissions.canManageFeeConfig) {
      return { success: false, error: "Permission denied: you are not authorized to manage fee configurations." };
    }

    var financeId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Fee_Configuration_Matrix");
    if (!sheet) return { success: false, error: "Fee_Configuration_Matrix tab not found." };

    var configId = "FEE-" + new Date().getTime();

    sheet.appendRow([
      configId,
      payload.centerId,
      payload.ageGroup,
      payload.billingIntervalDays,
      Number(payload.baseFeeAmount) || 0,
      Number(payload.kitFeeAmount) || 0,
      Number(payload.registrationFeeAmount) || 0
    ]);

    return { success: true, configId: configId };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function saveDiscountConfiguration(payload) {
  try {
    var hubIdCheck = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSSCheck = SpreadsheetApp.openById(hubIdCheck);
    var staffDataCheck = parseSheetToObjects(hubSSCheck.getSheetByName("Staff_Registry").getDataRange().getValues());
    var callerStaff = staffDataCheck.find(function(s) {
        return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (payload.staffEmail || "").toLowerCase().trim();
    });
    var callerPermissions = getRolePermissions(callerStaff ? callerStaff.Role_Type : "");
    if (!callerPermissions.canManageDiscounts) {
      return { success: false, error: "Permission denied: only Admins/Directors can manage discounts." };
    }

    var financeId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Discount_Registry");
    if (!sheet) return { success: false, error: "Discount_Registry tab not found." };

    var discountId = "DIS-" + new Date().getTime();
    sheet.appendRow([
      discountId,
      payload.name,
      Number(payload.percentage)
    ]);

    return { success: true, discountId: discountId };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function deleteInvoice(invoiceId, staffEmail, isDemoMode) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var staffObjects = parseSheetToObjects(hubSS.getSheetByName("Staff_Registry").getDataRange().getValues());
    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (staffEmail || "").toLowerCase().trim();
    });
    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");
    if (!permissions.isAdmin) {
      return { success: false, error: "Permission denied: only Admins/Directors can delete invoices." };
    }

    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Billing_Ledger_Invoices");
    if (!sheet) return { success: false, error: "Billing_Ledger_Invoices tab not found." };
    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Invoice_ID");
    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(invoiceId)) {
        sheet.deleteRow(r + 1);
        return { success: true };
      }
    }
    return { success: false, error: "Invoice not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
function deleteFeeConfig(feeConfigId, staffEmail, isDemoMode) {
  try {
    var hubIdCheck = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSSCheck = SpreadsheetApp.openById(hubIdCheck);
    var staffDataCheck = parseSheetToObjects(hubSSCheck.getSheetByName("Staff_Registry").getDataRange().getValues());
    var callerStaff = staffDataCheck.find(function(s) {
        return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (staffEmail || "").toLowerCase().trim();
    });
    var callerPermissions = getRolePermissions(callerStaff ? callerStaff.Role_Type : "");
    if (!callerPermissions.canManageFeeConfig) {
      return { success: false, error: "Permission denied: you are not authorized to delete fee configurations." };
    }

    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Fee_Configuration_Matrix");
    if (!sheet) return { success: false, error: "Fee_Configuration_Matrix tab not found." };
    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Config_ID");
    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(feeConfigId)) {
        sheet.deleteRow(r + 1);
        return { success: true };
      }
    }
    return { success: false, error: "Fee config not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function deleteDiscount(discountId, staffEmail, isDemoMode) {
  try {
    var hubIdCheck = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSSCheck = SpreadsheetApp.openById(hubIdCheck);
    var staffDataCheck = parseSheetToObjects(hubSSCheck.getSheetByName("Staff_Registry").getDataRange().getValues());
    var callerStaff = staffDataCheck.find(function(s) {
        return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (staffEmail || "").toLowerCase().trim();
    });
    var callerPermissions = getRolePermissions(callerStaff ? callerStaff.Role_Type : "");
    if (!callerPermissions.canManageDiscounts) {
      return { success: false, error: "Permission denied: only Admins/Directors can delete discounts." };
    }

    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var sheet = financeSS.getSheetByName("Discount_Registry");
    if (!sheet) return { success: false, error: "Discount_Registry tab not found." };
    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Discount_ID");
    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(discountId)) {
        sheet.deleteRow(r + 1);
        return { success: true };
      }
    }
    return { success: false, error: "Discount not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Safely formats a date value that may come back as either a clean string
 * or an auto-converted Date object from the sheet, into "dd MMM yyyy".
 */
function formatInvoiceDate(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "dd MMM yyyy");
  }
  return value; // already a clean string
}
function generateInvoicePDF(invoiceId, isDemoMode) {
  try {
    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var financeSS = SpreadsheetApp.openById(financeId);
    var invoiceSheet = financeSS.getSheetByName("Billing_Ledger_Invoices");
    var hubSS = SpreadsheetApp.openById(hubId);
    var rosterSheet = hubSS.getSheetByName("Academy_Roster");

    var invoices = parseSheetToObjects(invoiceSheet.getDataRange().getValues());
    var students = parseSheetToObjects(rosterSheet.getDataRange().getValues());

    var inv = invoices.find(function(i) { return i.Invoice_ID === invoiceId; });
    if (!inv) return { success: false, error: "Invoice not found." };

    var student = students.find(function(s) { return s.Student_ID === inv.Student_ID; });
    var studentName = student ? student.First_Name + " " + student.Last_Name : inv.Student_ID;
    var balance = (Number(inv.Total_Due) || 0) - (Number(inv.Amount_Paid) || 0);

    var regFeeOnInvoice = Number(inv.Registration_Fee_Amount) || 0;
    var kitFeeOnInvoice = Number(inv.Kit_Fee_Amount) || 0;
    var breakdownRows = "";
    if (regFeeOnInvoice > 0 || kitFeeOnInvoice > 0) {
      breakdownRows += '<div class="row"><span class="label">Tuition Fee (after discount)</span><span class="value">₹' + (Number(inv.Calculated_Net_Amount) || 0).toFixed(2) + '</span></div>';
      if (regFeeOnInvoice > 0) breakdownRows += '<div class="row"><span class="label">Registration Fee</span><span class="value">₹' + regFeeOnInvoice.toFixed(2) + '</span></div>';
      if (kitFeeOnInvoice > 0) breakdownRows += '<div class="row"><span class="label">Kit Fee</span><span class="value">₹' + kitFeeOnInvoice.toFixed(2) + '</span></div>';
    }

    var html = `<!DOCTYPE html><html><head><meta charset="UTF-8">
    <title>Invoice ${inv.Invoice_ID}</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 40px; color: #1e293b; max-width: 600px; margin: 0 auto; }
      .header { text-align: center; border-bottom: 2px solid #dc2626; padding-bottom: 20px; margin-bottom: 30px; }
      .header h1 { color: #dc2626; margin: 0; font-size: 28px; }
      .header p { margin: 4px 0; color: #64748b; font-size: 13px; }
      .invoice-id { background: #f1f5f9; padding: 10px 16px; border-radius: 8px; font-size: 13px; margin-bottom: 20px; }
      .row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
      .row:last-child { border-bottom: none; }
      .label { color: #64748b; }
      .value { font-weight: 700; }
      .total-row { background: #f8fafc; padding: 14px 16px; border-radius: 8px; margin-top: 20px; }
      .status { display: inline-block; padding: 4px 12px; border-radius: 6px; font-size: 12px; font-weight: 700; }
      .Fully_Paid { background: #f0fdf4; color: #166534; }
      .Partially_Paid { background: #fffbeb; color: #92400e; }
      .Unpaid { background: #fef2f2; color: #991b1b; }
      .footer { text-align: center; margin-top: 40px; font-size: 12px; color: #94a3b8; }
      @media print { body { padding: 20px; } button { display: none; } }
    </style></head><body>
    <div class="header">
      <h1>KEMP FC</h1>
      <p>Academy Fee Invoice</p>
    </div>
    <div class="invoice-id">
      Invoice ID: <strong>${inv.Invoice_ID}</strong> &nbsp;|&nbsp;
      Status: <span class="status ${inv.Payment_Status}">${(inv.Payment_Status || '').replace('_', ' ')}</span>
    </div>
    <div class="row"><span class="label">Student Name</span><span class="value">${studentName}</span></div>
    <div class="row"><span class="label">Student ID</span><span class="value">${inv.Student_ID}</span></div>
    <div class="row"><span class="label">Billing Period</span><span class="value">${formatInvoiceDate(inv.Billing_Cycle_Start_Date)} → ${formatInvoiceDate(inv.Billing_Cycle_End_Date)}</span></div>
    ${breakdownRows}
    <div class="row"><span class="label">Total Due</span><span class="value">₹${Number(inv.Total_Due).toFixed(2)}</span></div>
    <div class="row"><span class="label">Amount Paid</span><span class="value">₹${Number(inv.Amount_Paid).toFixed(2)}</span></div>
    <div class="total-row row"><span class="label">Balance</span><span class="value" style="color:${balance > 0 ? '#dc2626' : '#166534'};">₹${balance.toFixed(2)}</span></div>
    <div class="footer">
      <p>Kemp FC Academy &nbsp;|&nbsp; Generated on ${new Date().toLocaleDateString('en-IN')}</p>
      <p style="margin-top:16px;"><button onclick="window.print()" style="background:#dc2626; color:white; border:none; padding:10px 24px; border-radius:6px; cursor:pointer; font-size:14px;">🖨️ Print / Save as PDF</button></p>
    </div>
    </body></html>`;

    return { success: true, html: html };
  } catch (error) {
    return { success: false, error: error.toString() };
  }

}

// function TEMP_authorizeMailSending() {
//   MailApp.sendEmail({
//     to: "kempintern01@gmail.com",
//     subject: "Test — Authorization Check",
//     htmlBody: "If you received this, MailApp permission is now granted."
//   });
// }
/**
 * Sends a single payment reminder email to the parent of the given invoice.
 */
function sendPaymentReminderEmail(invoiceId, isDemoMode) {
  try {
    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;

    var financeSS = SpreadsheetApp.openById(financeId);
    var invoiceSheet = financeSS.getSheetByName("Billing_Ledger_Invoices");
    var invoices = parseSheetToObjects(invoiceSheet.getDataRange().getValues());
    var invoice = invoices.find(function(i) { return String(i.Invoice_ID) === String(invoiceId); });
    if (!invoice) return { success: false, error: "Invoice not found." };

    var hubSS = SpreadsheetApp.openById(hubId);
    var rosterSheet = hubSS.getSheetByName("Academy_Roster");
    var roster = parseSheetToObjects(rosterSheet.getDataRange().getValues());
    var student = roster.find(function(s) { return String(s.Student_ID) === String(invoice.Student_ID); });
    if (!student) return { success: false, error: "Student record not found for this invoice." };
    if (!student.Parent_Email) return { success: false, error: "No Parent_Email on file for this student." };

    var branding = getBrandingConfig("default");
    var balance = (Number(invoice.Total_Due) || 0) - (Number(invoice.Amount_Paid) || 0);

    var result = dispatchReminderEmail(student, invoice, balance, branding);
    return result;
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Sends payment reminders to every currently Unpaid / Partially_Paid invoice.
 * Returns a summary so the admin can see what happened.
 */
function sendBulkPaymentReminders(isDemoMode) {
  try {
    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;

    var financeSS = SpreadsheetApp.openById(financeId);
    var invoiceSheet = financeSS.getSheetByName("Billing_Ledger_Invoices");
    var invoices = parseSheetToObjects(invoiceSheet.getDataRange().getValues());

    var hubSS = SpreadsheetApp.openById(hubId);
    var rosterSheet = hubSS.getSheetByName("Academy_Roster");
    var roster = parseSheetToObjects(rosterSheet.getDataRange().getValues());

    var branding = getBrandingConfig("default");

    var unpaid = invoices.filter(function(inv) {
      return inv.Payment_Status === "Unpaid" || inv.Payment_Status === "Partially_Paid";
    });

    var sentCount = 0;
    var skipped = [];

    unpaid.forEach(function(invoice) {
      var student = roster.find(function(s) { return String(s.Student_ID) === String(invoice.Student_ID); });
      if (!student || !student.Parent_Email) {
        skipped.push(invoice.Invoice_ID + " (no parent email on file)");
        return;
      }
      var balance = (Number(invoice.Total_Due) || 0) - (Number(invoice.Amount_Paid) || 0);
      var result = dispatchReminderEmail(student, invoice, balance, branding);
      if (result.success) sentCount++;
      else skipped.push(invoice.Invoice_ID + " (" + result.error + ")");
    });

    return { success: true, sentCount: sentCount, totalUnpaid: unpaid.length, skipped: skipped };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Shared helper: builds and sends the branded HTML reminder email.
 */
function dispatchReminderEmail(student, invoice, balance, branding) {
  try {
    var playerName = (student.First_Name || "") + " " + (student.Last_Name || "");
    var parentName = student.Parent_Name || "Parent/Guardian";

    // Format dates cleanly (e.g. "01 Aug 2026") instead of raw Date.toString() output.
    function formatCleanDate(dateValue) {
      if (!dateValue) return "";
      var d = (dateValue instanceof Date) ? dateValue : new Date(dateValue);
      if (isNaN(d.getTime())) return String(dateValue); // fallback if it's not a valid date
      return Utilities.formatDate(d, GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "dd MMM yyyy");
    }

    var formattedStartDate = formatCleanDate(invoice.Billing_Cycle_Start_Date);
    var formattedEndDate = formatCleanDate(invoice.Billing_Cycle_End_Date);

    var subject = branding.Academy_Name + " — Payment Reminder for " + playerName.trim();

    var htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: ${branding.Color_Light};">
        <div style="text-align:center; margin-bottom:20px;">
          ${branding.Logo_URL ? `<img src="${branding.Logo_URL}" alt="${branding.Academy_Name}" style="max-height:48px; margin-bottom:8px;">` : ''}
          <h2 style="color:${branding.Color_Primary}; margin:0;">${branding.Academy_Name}</h2>
        </div>
        <div style="background:white; border-radius:12px; padding:20px; border:1px solid ${branding.Color_Border};">
          <p style="font-size:14px; color:#334155;">Dear ${parentName},</p>
          <p style="font-size:14px; color:#334155; line-height:1.6;">
            This is a reminder that a payment is due for <strong>${playerName.trim()}</strong>.
          </p>
          <div style="background:${branding.Color_Light}; border-radius:8px; padding:14px; margin:16px 0; font-size:14px; color:#1e293b;">
            <div>Invoice: <strong>${invoice.Invoice_ID}</strong></div>
            <div>Billing Period: <strong>${formattedStartDate} → ${formattedEndDate}</strong></div>
            <div style="margin-top:8px; font-size:16px;">Amount Due: <strong style="color:${branding.Color_Primary};">₹${balance.toFixed(2)}</strong></div>
          </div>
          <p style="font-size:13px; color:#64748b; line-height:1.6;">
            Please arrange payment at your earliest convenience. If you've already paid, kindly disregard this message.
          </p>
        </div>
        <p style="text-align:center; font-size:11px; color:#94a3b8; margin-top:16px;">
          ${branding.Academy_Name} Management Suite
        </p>
      </div>
    `;

    MailApp.sendEmail({
      to: student.Parent_Email,
      subject: subject,
      htmlBody: htmlBody
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
//for permission
function getRolePermissions(roleType) {
  var role = (roleType || "").trim();

  var isAdmin = (role === "Director" || role === "Admin");
  var isAdminManager = (role === "Administrative_Manager");
  var isAccounts = (role === "Accounts");
  var isHeadCoach = (role === "Head_Coach");
  var isFieldStaff = (role === "Head_Coach" || role === "Coach" || role === "Team_Manager" || role === "Physio" || role === "Scout");

  return {
    isAdmin: isAdmin,
    canManageStaff: isAdmin || isAdminManager,
    canManageApplications: isAdmin || isAdminManager,
    canManageFeeConfig: isAdmin || isAccounts,
    canManageDiscounts: isAdmin || isAccounts,
    canViewInvoices: isAdmin || isAdminManager || isAccounts,
    canGenerateInvoice: isAdmin || isAdminManager || isAccounts,
    canApproveLeave: isAdmin || isAdminManager || isHeadCoach,
    canUseDemoToggle: isAdmin,
        // Evaluation is a coaching task, restricted the same way Attendance-taking is —
    // Accounts can see the module but cannot act in it.
    canConductEvaluations: isAdmin || isAdminManager || isFieldStaff,
    // Student Attendance (marking which students are present) is restricted the same way.
    canTakeStudentAttendance: isAdmin || isAdminManager || isFieldStaff,
    // Staff Attendance (checking YOURSELF in/out) is available to every staff member,
    // since every role is staff and needs to log their own attendance.
    canMarkOwnStaffAttendance: true,
    roleType: role
  };
}

/**
 * Derives which apps a staff member should be able to log into, based purely
 * on their Role_Type. Replaces the old manual "Grant Login Access To" checkboxes.
 */
function getAppAccessForRole(roleType) {
  // Per the required access model: every internal staff role can SEE/log into
  // every module. What each role can actually DO inside a module is controlled
  // separately by getRolePermissions() at the action level, not by blocking
  // login to the app itself.
  return ["eval", "attendance", "billing", "staff"];
}
// ========================================================================
// 🧑‍💼 STAFF BOARD — STAFF REGISTRY MANAGEMENT ENGINE
// ========================================================================

/**
 * Loads all data needed for the Staff Board: staff list + centers for assignment.
 */
function getStaffBoardContext(isDemoMode, staffEmail) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var currentUserEmail = staffEmail || Session.getActiveUser().getEmail();

    var hubSS = SpreadsheetApp.openById(hubId);
    var staffValues = hubSS.getSheetByName("Staff_Registry").getDataRange().getValues();
    var facilityValues = hubSS.getSheetByName("Facilities_Matrix").getDataRange().getValues();

    var staffObjects = parseSheetToObjects(staffValues);

    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === currentUserEmail.toLowerCase().trim();
    });

    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");

    return JSON.parse(JSON.stringify({
      success: true,
      staff: staffObjects,
      facilities: parseSheetToObjects(facilityValues),
      isAdmin: permissions.isAdmin,
      permissions: permissions
    }));
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Generates the next sequential Staff_ID (e.g. STF-001, STF-002...)
 */
function generateNextStaffId(existingStaff) {
  var maxNum = 0;
  existingStaff.forEach(function(s) {
    var match = String(s.Staff_ID || "").match(/STF-(\d+)/);
    if (match) {
      var num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  });
  var nextNum = maxNum + 1;
  var padded = ("000" + nextNum).slice(-3);
  return "STF-" + padded;
}

/**
 * Adds a new staff member to Staff_Registry.
 * payload: { fullName, email, roleType, centerId, grantAppAccess: ["eval","attendance","billing"], staffEmail }
 */
function addStaffMember(payload) {
  try {
    var hubId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var sheet = hubSS.getSheetByName("Staff_Registry");
    if (!sheet) return { success: false, error: "Staff_Registry tab not found." };

    var existingStaff = parseSheetToObjects(sheet.getDataRange().getValues());
    var normalizedEmail = (payload.email || "").toLowerCase().trim();

    var alreadyExists = existingStaff.some(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === normalizedEmail;
    });
    if (alreadyExists) {
      return { success: false, error: "A staff member with this email already exists." };
    }

    var newStaffId = generateNextStaffId(existingStaff);

    sheet.appendRow([
      newStaffId,
      payload.fullName || "",
      normalizedEmail,
      payload.roleType || "",
      payload.centerId || "",
      "Active"
    ]);

    // Auto-derive login access from Role_Type
    var derivedAccess = getAppAccessForRole(payload.roleType);
    if (derivedAccess.length > 0) {
      provisionIAMAccess(normalizedEmail, derivedAccess, payload.isDemoMode);
    }

    return { success: true, staffId: newStaffId };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
/**
 * Returns the current list of app scopes (e.g. ["eval","attendance"]) for a given email,
 * so the Edit Staff modal can pre-check the right boxes.
 */

/**
 * Edits an existing staff member's Full_Name, Role_Type, Assigned_Center_ID.
 * payload: { staffId, fullName, roleType, centerId }
 */
function updateStaffMember(payload) {
  try {
    var hubId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var sheet = hubSS.getSheetByName("Staff_Registry");
    if (!sheet) return { success: false, error: "Staff_Registry tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Staff_ID");
    var nameIdx = headers.indexOf("Full_Name");
    var roleIdx = headers.indexOf("Role_Type");
    var centerIdx = headers.indexOf("Assigned_Center_ID");
    var emailIdx = headers.indexOf("Email_Address");

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(payload.staffId)) {
        sheet.getRange(r + 1, nameIdx + 1).setValue(payload.fullName || "");
        sheet.getRange(r + 1, roleIdx + 1).setValue(payload.roleType || "");
        sheet.getRange(r + 1, centerIdx + 1).setValue(payload.centerId || "");

        // Auto-derive login access from Role_Type — keeps access in sync automatically on any edit
        var staffEmail = data[r][emailIdx];
        var derivedAccess = getAppAccessForRole(payload.roleType);
                setIAMAccessExact(staffEmail, derivedAccess, payload.isDemoMode);

        return { success: true };
      }
    }
    return { success: false, error: "Staff member not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Toggles a staff member's Status between Active and Terminated.
 */
function updateStaffStatus(staffId, newStatus, staffEmail, isDemoMode) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var sheet = hubSS.getSheetByName("Staff_Registry");
    if (!sheet) return { success: false, error: "Staff_Registry tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Staff_ID");
    var statusIdx = headers.indexOf("Status");

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(staffId)) {
        sheet.getRange(r + 1, statusIdx + 1).setValue(newStatus);
        return { success: true };
      }
    }
    return { success: false, error: "Staff member not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Admin-only hard delete of a staff row (e.g. entered by mistake).
 * Prefer updateStaffStatus('Terminated') for real departures — this keeps no audit trail.
 */
function deleteStaffMember(staffId, staffEmail, isDemoMode) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var sheet = hubSS.getSheetByName("Staff_Registry");
    if (!sheet) return { success: false, error: "Staff_Registry tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Staff_ID");

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(staffId)) {
        sheet.deleteRow(r + 1);
        return { success: true };
      }
    }
    return { success: false, error: "Staff member not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Grants a staff member login access to one or more apps by creating/updating
 * their IAM_Registry row. New rows start with a blank password (self-registration
 * on first login), matching the existing State-A onboarding flow.
 * appScopesArray e.g. ["eval","attendance","billing","staff"]
 */
function provisionIAMAccess(email, appScopesArray, isDemoMode) {
  try {
    var vaultId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CONFIG_IAM_MASTER_ID : GLOBAL_SYSTEM_CONFIG.CONFIG_IAM_MASTER_ID;
    var sheet = SpreadsheetApp.openById(vaultId).getSheetByName("IAM_Registry");
    var data = sheet.getDataRange().getValues();
    var normalizedEmail = email.toLowerCase().trim();
    var newScopesString = appScopesArray.join(",");

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).toLowerCase().trim() === normalizedEmail) {
        // Row exists — merge in any newly granted scopes without wiping existing ones
        var existingScopes = String(data[i][3] || "").split(",").map(function(s){ return s.trim(); }).filter(Boolean);
        appScopesArray.forEach(function(scope) {
          if (existingScopes.indexOf(scope) === -1) existingScopes.push(scope);
        });
        sheet.getRange(i + 1, 4).setValue(existingScopes.join(","));
        sheet.getRange(i + 1, 2).setValue("Active"); // ensure not Suspended
        return { success: true, updated: true };
      }
    }

    // No row yet — create one with blank password (triggers self-registration)
    sheet.appendRow([normalizedEmail, "Active", "", newScopesString, ""]);
    return { success: true, created: true };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
function isValidHexColor(value) {
  return typeof value === "string" && /^#[0-9A-Fa-f]{6}$/.test(value.trim());
}

function getBrandingConfig(academyId) {
  var fallback = {
    Academy_ID: "default",
    Academy_Name: "KEMP FC",
    Logo_URL: "",
    Color_Primary: "#cc0000",
    Color_Dark: "#1e293b",
    Color_Light: "#f8fafc",
    Color_Border: "#cbd5e1",
    Color_Blue: "#0288d1",
    Color_Success: "#16a34a"
  };

  try {
    var hubSS = SpreadsheetApp.openById(GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID);
    var sheet = hubSS.getSheetByName("Branding_Config");
    if (!sheet) return fallback;

    var rows = parseSheetToObjects(sheet.getDataRange().getValues());
    var targetId = academyId || "default";
    var match = rows.find(function(r) { return String(r.Academy_ID).toLowerCase() === targetId.toLowerCase(); });

    if (!match) return fallback;

    // Validate every color field individually — fall back to Kemp's value if malformed
    var colorFields = ["Color_Primary", "Color_Dark", "Color_Light", "Color_Border", "Color_Blue", "Color_Success"];
    colorFields.forEach(function(field) {
      if (!isValidHexColor(match[field])) {
        match[field] = fallback[field];
      }
    });

    return match;
  } catch (e) {
    return fallback;
  }
}
/**
 * Returns the current list of app scopes (e.g. ["eval","attendance"]) for a given email,
 * so the Edit Staff modal can pre-check the right boxes.
 */
function getIAMAccessForEmail(email) {
  try {
    var vaultId = GLOBAL_SYSTEM_CONFIG.CONFIG_IAM_MASTER_ID;
    var sheet = SpreadsheetApp.openById(vaultId).getSheetByName("IAM_Registry");
    var data = sheet.getDataRange().getValues();
    var normalizedEmail = (email || "").toLowerCase().trim();

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).toLowerCase().trim() === normalizedEmail) {
        return String(data[i][3] || "").split(",").map(function(s){ return s.trim(); }).filter(Boolean);
      }
    }
    return []; // no IAM row yet — no access granted
  } catch (error) {
    return [];
  }
}
/**
 * Sets a staff member's app access to exactly the given scopes (replaces, does not merge).
 * Used by Edit Staff so removing a checkbox actually revokes that access.
 */
function setIAMAccessExact(email, appScopesArray, isDemoMode) {
  try {
    var vaultId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CONFIG_IAM_MASTER_ID : GLOBAL_SYSTEM_CONFIG.CONFIG_IAM_MASTER_ID;
    var sheet = SpreadsheetApp.openById(vaultId).getSheetByName("IAM_Registry");
    var data = sheet.getDataRange().getValues();
    var normalizedEmail = (email || "").toLowerCase().trim();
    var newScopesString = (appScopesArray || []).join(",");

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).toLowerCase().trim() === normalizedEmail) {
        sheet.getRange(i + 1, 4).setValue(newScopesString);
        return { success: true, updated: true };
      }
    }

    // No row yet — create with blank password (self-registration on first login)
    sheet.appendRow([normalizedEmail, "Active", "", newScopesString, ""]);
    return { success: true, created: true };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
function getCustomSessionColumns(sessionName, isDemoMode) {
  try {
    var ss = SpreadsheetApp.openById(
      isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_EVALUATIONS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_EVALUATIONS_ID
    );
    var sheet = ss.getSheetByName(sessionName);
    if (!sheet) return [];
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    return headers.filter(function(h) { return h !== ''; });
  } catch(e) {
    return [];
  }
}

function saveCustomSessionEntry(sessionName, rowData, coachEmail, isDemoMode) {
  try {
    var ss = SpreadsheetApp.openById(
      isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_EVALUATIONS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_EVALUATIONS_ID
    );
    var sheet = ss.getSheetByName(sessionName);
    Logger.log("Session name received: " + sessionName);
    if (!sheet) return { success: false, error: "Session sheet not found." };

    // Read existing headers (row 1)
    var lastCol = sheet.getLastColumn();
    var headers = lastCol > 0 ? sheet.getRange(1, 1, 1, lastCol).getValues()[0] : [];

    // Make sure the required identity columns exist, in the right order,
    // followed by any custom columns already present, followed by anything
    // new in rowData that isn't a header yet.
    var requiredFirst = ['TX_Signature_Token', 'Player_Name', 'Trial_Number_Or_Bib', 'Session_Date'];

    var missingRequired = requiredFirst.filter(function(h) { return headers.indexOf(h) === -1; });

    var incomingKeys = Object.keys(rowData);
    var missingFromIncoming = incomingKeys.filter(function(k) {
      return headers.indexOf(k) === -1 && requiredFirst.indexOf(k) === -1;
    });

    var headersChanged = false;

    // If the sheet is brand new (no headers at all), build the full header row.
    if (headers.length === 0) {
      headers = requiredFirst.concat(missingFromIncoming);
      headersChanged = true;
    } else {
      // Insert any missing required columns at the front (only if truly missing)
      if (missingRequired.length > 0) {
        headers = requiredFirst.concat(headers.filter(function(h) { return requiredFirst.indexOf(h) === -1; }));
        headersChanged = true;
      }
      // Append any new custom columns not yet tracked
      if (missingFromIncoming.length > 0) {
        headers = headers.concat(missingFromIncoming);
        headersChanged = true;
      }
    }

    if (headersChanged) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }

    var row = headers.map(function(h) { return rowData[h] || ''; });
    sheet.appendRow(row);

    return { success: true };
  } catch(e) {
    return { success: false, error: e.toString() };
  }
}

//app custom
function getAllCustomSessions(isDemoMode) {
  try {
    var ss = SpreadsheetApp.openById(
      isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_EVALUATIONS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_EVALUATIONS_ID
    );
    var sheets = ss.getSheets();
    return sheets
      .map(function(s) { return s.getName(); })
      .filter(function(name) { return name.startsWith('CUSTOM_'); });
  } catch(e) {
    return [];
  }
}

function addColumnsToExistingSession(sessionName, newColumns, isDemoMode) {
  try {
    var PROTECTED_COLUMNS = ['TX_Signature_Token', 'Player_Name', 'Trial_Number_Or_Bib', 'Session_Date'];
    var blocked = newColumns.filter(function(c) { return PROTECTED_COLUMNS.indexOf(c) !== -1; });
    if (blocked.length > 0) {
      return { success: false, error: "These column names are reserved: " + blocked.join(', ') };
    }

    var ss = SpreadsheetApp.openById(
      isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_EVALUATIONS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_EVALUATIONS_ID
    );
    
    var sheet = ss.getSheetByName(sessionName);
    if (!sheet) return { success: false, error: "Session not found." };

    var lastCol = sheet.getLastColumn();
    var newHeaders = newColumns;
    
    // Add new column headers
    sheet.getRange(1, lastCol + 1, 1, newHeaders.length).setValues([newHeaders]);

    return { success: true };
  } catch(e) {
    return { success: false, error: e.toString() };
  }
}
function removeColumnFromSession(sessionName, colName, isDemoMode) {
  try {
    var PROTECTED_COLUMNS = ['TX_Signature_Token', 'Player_Name', 'Trial_Number_Or_Bib', 'Session_Date'];
    if (PROTECTED_COLUMNS.indexOf(colName) !== -1) {
      return { success: false, error: "This column is required and cannot be removed." };
    }

    var ss = SpreadsheetApp.openById(
      isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_EVALUATIONS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_EVALUATIONS_ID
    );
    var sheet = ss.getSheetByName(sessionName);
    if (!sheet) return { success: false, error: "Session not found." };

    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var colIndex = headers.indexOf(colName);
    if (colIndex === -1) return { success: false, error: "Column not found." };

    sheet.deleteColumn(colIndex + 1);
    return { success: true };
  } catch(e) {
    return { success: false, error: e.toString() };
  }
}
function getAttendanceRecordsForReport(centerId, batchId, dateVal, monthVal, isDemoMode) {
  try {
    var targetId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_ATTENDANCE_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_ATTENDANCE_ID;
    var ss = SpreadsheetApp.openById(targetId);
    var sheet = ss.getSheetByName("Student_Attendance_Log");
    if (!sheet) return { success: false, error: "Student_Attendance_Log tab not found." };

    var data = sheet.getDataRange().getValues();
    // Columns written by submitStudentAttendance in order:
    // [0] Log_ID, [1] Timestamp, [2] Center_ID, [3] Batch_ID, [4] Student_ID, [5] Status, [6] Logged_By
    var records = [];

    for (var r = 1; r < data.length; r++) {
      var row = data[r];
      var rowCenter = String(row[2] || "");
      var rowBatch = String(row[3] || "");
      var rowTimestamp = row[1];

      if (rowCenter !== centerId) continue;
      if (batchId && rowBatch !== batchId) continue;

      var rowDateStr = "";
      if (rowTimestamp instanceof Date) {
        rowDateStr = Utilities.formatDate(rowTimestamp, GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "yyyy-MM-dd");
      } else {
        rowDateStr = String(rowTimestamp || "").substring(0, 10);
      }

      if (dateVal) {
        if (rowDateStr !== dateVal) continue;
      } else if (monthVal) {
        if (rowDateStr.substring(0, 7) !== monthVal) continue;
      }

      records.push({
        studentId: row[4],
        batchId: rowBatch,
        status: row[5]
      });
    }

    return { success: true, records: records };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
function getStaffAttendanceRecordsForReport(dateVal, monthVal, isDemoMode) {
  try {
    var targetId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_ATTENDANCE_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_ATTENDANCE_ID;
    var ss = SpreadsheetApp.openById(targetId);
    var sheet = ss.getSheetByName("Staff_Attendance_Log");
    if (!sheet) return { success: false, error: "Staff_Attendance_Log tab not found." };

    var data = sheet.getDataRange().getValues();
    var summary = {};

    for (var r = 1; r < data.length; r++) {
      var row = data[r];
      var rowEmail = String(row[1] || "");
      var rowName = String(row[2] || rowEmail);
      var rowAttendanceDateRaw = row[4];
      var rowTimestamp = row[5];

      var rowDateStr = "";
      if (rowAttendanceDateRaw instanceof Date) {
        rowDateStr = Utilities.formatDate(rowAttendanceDateRaw, GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "yyyy-MM-dd");
      } else if (rowAttendanceDateRaw) {
        rowDateStr = String(rowAttendanceDateRaw).substring(0, 10);
      } else if (rowTimestamp instanceof Date) {
        rowDateStr = Utilities.formatDate(rowTimestamp, GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "yyyy-MM-dd");
      } else if (rowTimestamp) {
        rowDateStr = String(rowTimestamp).substring(0, 10);
      }

      if (!rowDateStr) continue;

      if (dateVal) {
        if (rowDateStr !== dateVal) continue;
      } else if (monthVal) {
        if (rowDateStr.substring(0, 7) !== monthVal) continue;
      }

      if (!summary[rowEmail]) {
        summary[rowEmail] = { name: rowName, email: rowEmail, daysLogged: 0, dates: [] };
      }
      summary[rowEmail].daysLogged++;
      summary[rowEmail].dates.push(rowDateStr);
    }

    return { success: true, summary: Object.values(summary) };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
function getStudentEvaluationReport(studentId, studentFullName, isDemoMode) {
  try {
    var targetWarehouseId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_EVALUATIONS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_EVALUATIONS_ID;
    var ss = SpreadsheetApp.openById(targetWarehouseId);
    var normalizedTarget = (studentFullName || "").trim().toLowerCase();

    if (!normalizedTarget) {
      return { success: false, error: "No student name provided to match against." };
    }

    var evaluations = [];

    ss.getSheets().forEach(function(sheet) {
      var tabName = sheet.getName();
      var lastRow = sheet.getLastRow();
      var lastCol = sheet.getLastColumn();
      if (lastRow < 2 || lastCol < 1) return;

      var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
      var playerNameIdx = headers.indexOf("Player_Name");
      if (playerNameIdx === -1) return;

      var evalTypeIdx = headers.indexOf("Evaluation_Type");
      var isCustomTab = tabName.indexOf('CUSTOM_') === 0;
      var rows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();

      rows.forEach(function(row) {
        var rowPlayerName = String(row[playerNameIdx] || "").trim().toLowerCase();
        if (rowPlayerName !== normalizedTarget) return;

        var evalType = evalTypeIdx !== -1 ? String(row[evalTypeIdx] || "") : (isCustomTab ? "Custom" : "");
        var isTrial = evalType.toLowerCase() === "trial";

        var rowObject = {};
        headers.forEach(function(header, i) {
          var val = row[i];
          if (val === "" || val === undefined || val === null) return;
          if (val instanceof Date) {
            val = Utilities.formatDate(val, GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "yyyy-MM-dd");
          }
          rowObject[header] = val;
        });

        evaluations.push({
          sessionTab: tabName,
          evaluationType: evalType,
          matchConfidence: isCustomTab
            ? "Unverified (Custom session — typed name match)"
            : (isTrial ? "Unverified (Trial — typed name match)" : "Verified (Roster-linked)"),
          data: rowObject
        });
      });
    });

    evaluations.sort(function(a, b) {
      var rawA = a.data["Assessment_Date"] || a.data["Session_Date"];
      var rawB = b.data["Assessment_Date"] || b.data["Session_Date"];
      var dateA = rawA ? new Date(rawA) : null;
      var dateB = rawB ? new Date(rawB) : null;
      if (!dateA && !dateB) return 0;
      if (!dateA) return 1;
      if (!dateB) return -1;
      return dateA - dateB;
    });

    return {
      success: true,
      studentId: studentId,
      studentName: studentFullName,
      totalEvaluations: evaluations.length,
      evaluations: evaluations
    };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}


//filter by the billing_start date to create an invocie
function getMonthlyInvoiceReport(selectedMonth, selectedCenter, isDemoMode, exactDate) {
  try {
    var financeId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_FINANCIALS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_FINANCIALS_ID;
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;

    var financeSS = SpreadsheetApp.openById(financeId);
    var invoiceSheet = financeSS.getSheetByName("Billing_Ledger_Invoices");
    if (!invoiceSheet) return { success: false, error: "Billing_Ledger_Invoices tab not found." };

    var invoices = parseSheetToObjects(invoiceSheet.getDataRange().getValues());

    var hubSS = SpreadsheetApp.openById(hubId);
    var rosterSheet = hubSS.getSheetByName("Academy_Roster");
    var students = parseSheetToObjects(rosterSheet.getDataRange().getValues());
    var studentLookup = {};
    students.forEach(function(s) { studentLookup[s.Student_ID] = s; });

    var matched = [];
    var skippedInvalidDate = [];

    invoices.forEach(function(inv) {
      var rawDate = inv.Billing_Cycle_Start_Date;
      var dateStr = "";

      if (rawDate instanceof Date) {
        dateStr = Utilities.formatDate(rawDate, GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "yyyy-MM-dd");
      } else if (rawDate) {
        dateStr = String(rawDate).substring(0, 10);
      }

      if (!dateStr) {
        skippedInvalidDate.push(inv.Invoice_ID || "(unknown ID)");
        return;
      }

      var invMonth = dateStr.substring(0, 7);
      if (invMonth !== selectedMonth) return;

      // Optional drill-down: exact Billing_Cycle_Start_Date match
      if (exactDate && dateStr !== exactDate) return;

      var student = studentLookup[inv.Student_ID];
      var studentName = student ? (student.First_Name + " " + student.Last_Name) : inv.Student_ID;
      var studentCenter = student ? student.Academy_Center_ID : "";

      if (selectedCenter && studentCenter !== selectedCenter) return;

      matched.push({
        invoiceId: inv.Invoice_ID,
        studentId: inv.Student_ID,
        studentName: studentName,
        centerId: studentCenter,
        billingCycleStart: dateStr,
        billingCycleEnd: inv.Billing_Cycle_End_Date instanceof Date
          ? Utilities.formatDate(inv.Billing_Cycle_End_Date, GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "yyyy-MM-dd")
          : String(inv.Billing_Cycle_End_Date || ""),
        totalDue: Number(inv.Total_Due) || 0,
        amountPaid: Number(inv.Amount_Paid) || 0,
        balance: (Number(inv.Total_Due) || 0) - (Number(inv.Amount_Paid) || 0),
        paymentStatus: inv.Payment_Status || "",
        paymentDate: inv.Payment_Date || "",
        paymentMode: inv.Payment_Mode || ""
      });
    });

    return JSON.parse(JSON.stringify({
      success: true,
      selectedMonth: selectedMonth,
      selectedCenter: selectedCenter || "All Centers",
      exactDate: exactDate || null,
      records: matched,
      skippedInvalidDateCount: skippedInvalidDate.length,
      skippedInvalidDateIds: skippedInvalidDate
    }));
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
const CENTERS = [
  { id: "CTR_WHITEFIELD", name: "Whitefield Center", latitude: 12.9790278, longitude: 77.7114942 },
  { id: "CTR_GAW", name: "GAW Center", latitude: 12.965468, longitude: 77.7322951 },
  { id: "CTR_GAS", name: "GAS Center", latitude: 12.8976118, longitude: 77.6820773 },
  { id: "CTR_VELOCT", name: "VeloCT Center", latitude: 12.90254566, longitude: 77.68686796 }
];

function calculateDistanceInMeters(lat1, lon1, lat2, lon2) {
  var R = 6371000;
  var toRad = function(deg) { return deg * Math.PI / 180; };
  var dLat = toRad(lat2 - lat1);
  var dLon = toRad(lon2 - lon1);
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
          Math.sin(dLon / 2) * Math.sin(dLon / 2);
  var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Validates a coach's live GPS location against their assigned center.
 * Returns { allowed: true/false, distanceMeters, centerId, centerName, reason }
 * Staff assigned to "ALL" centers are exempt (no single center to check against).
 */

function parseCoordinatesFromToken(token) {
  if (!token) return null;
  var parts = String(token).split(",");
  if (parts.length !== 2) return null;
  var lat = parseFloat(parts[0].trim());
  var lon = parseFloat(parts[1].trim());
  if (isNaN(lat) || isNaN(lon)) return null;
  return { latitude: lat, longitude: lon };
}
/**
 * Validates a coach's live GPS location against their assigned center,
 * using coordinates stored in Facilities_Matrix (Geographic_City_Boundary_Token: "lat,lon").
 */
function validateCoachLocation(centerId, latitude, longitude, isDemoMode) {
  var lat = Number(latitude);
  var lon = Number(longitude);
  if (isNaN(lat) || isNaN(lon)) {
    return { allowed: false, reason: "Could not obtain a valid GPS location." };
  }

  var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
  var hubSS = SpreadsheetApp.openById(hubId);
  var facilitySheet = hubSS.getSheetByName("Facilities_Matrix");
  var facilities = parseSheetToObjects(facilitySheet.getDataRange().getValues());

  // Check distance against EVERY center, not just the staff member's assigned one —
  // a staff member covering a different center today should still be able to check in
  // there, as long as they're physically within range of SOME real center.
  var nearest = null;

  facilities.forEach(function(center) {
    if (!center.Geographic_City_Boundary_Token) return;
    var coords = String(center.Geographic_City_Boundary_Token).split(",");
    var centerLat = Number(coords[0]);
    var centerLon = Number(coords[1]);
    if (isNaN(centerLat) || isNaN(centerLon)) return;

    var distance = calculateDistanceInMeters(lat, lon, centerLat, centerLon);
    if (!nearest || distance < nearest.distance) {
      nearest = { distance: distance, center: center };
    }
  });

  if (!nearest) {
    return { allowed: false, reason: "No centers with valid coordinates found in Facilities_Matrix." };
  }

  // Radius is configurable per center (set when the center is created/edited) —
  // falls back to 500m if a center predates this feature or was left blank.
  var allowedRadius = Number(nearest.center.Geofence_Radius_Meters);
  if (isNaN(allowedRadius) || allowedRadius <= 0) allowedRadius = 500;

  // Every staff member — including "ALL"-assigned roaming staff — must be within
  // that center's configured radius of SOME real center. "ALL" only means they're
  // not locked to one fixed center; it should never mean the geofence is skipped entirely.
  var allowed = nearest.distance <= allowedRadius;
  var isAssignedCenter = !centerId || centerId === "ALL" ? true : String(nearest.center.Center_ID).trim() === String(centerId).trim();

  return {
    allowed: allowed,
    distanceMeters: Math.round(nearest.distance),
    allowedRadiusMeters: allowedRadius,
    centerId: nearest.center.Center_ID,
    centerName: nearest.center.Center_Name,
    isAssignedCenter: isAssignedCenter,
    reason: allowed ? "" : "You are approximately " + Math.round(nearest.distance) + " meters from your nearest center (" + nearest.center.Center_Name + "). You must be within " + allowedRadius + " meters of a center to mark attendance."
  };
}
//for new academy to automatically enter all there data

function bulkImportRosterStudents(rows, staffEmail, isDemoMode) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);

    var staffSheet = hubSS.getSheetByName("Staff_Registry");
    var staffObjects = parseSheetToObjects(staffSheet.getDataRange().getValues());
    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (staffEmail || "").toLowerCase().trim();
    });
    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");
    if (!permissions.canManageStaff) {
      return { success: false, error: "You do not have permission to import roster data." };
    }

    var rosterSheet = hubSS.getSheetByName("Academy_Roster");
    if (!rosterSheet) return { success: false, error: "Academy_Roster tab not found." };

    var existingRoster = parseSheetToObjects(rosterSheet.getDataRange().getValues());
    var existingIds = {};
    existingRoster.forEach(function(s) { existingIds[String(s.Student_ID)] = true; });

    var facilitySheet = hubSS.getSheetByName("Facilities_Matrix");
    var facilities = parseSheetToObjects(facilitySheet.getDataRange().getValues());
    var validCenterIds = {};
    facilities.forEach(function(f) { validCenterIds[String(f.Center_ID)] = true; });

    var batchSheet = hubSS.getSheetByName("Batches_Registry");
    var batches = parseSheetToObjects(batchSheet.getDataRange().getValues());
    var validBatches = {};
    batches.forEach(function(b) { validBatches[String(b.Batch_ID)] = String(b.Center_ID); });

    var tz = GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE;
    var today = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");

    var importedCount = 0;
    var skipped = [];
    var newRows = [];
    var workingRoster = existingRoster.slice(); // grows as we assign new IDs, so generateNextStudentId sees them

var REQUIRED_FIELDS = ["First_Name", "Last_Name", "DOB", "Parent_Name", "Parent_Email", "Parent_Phone",
  "Kit_Size_Shirt", "Kit_Size_Shorts", "Medical_Alert_Flags", "Onboarding_Date", "Status"];

    rows.forEach(function(row, index) {
      var rowNum = index + 2;
      var rowIssues = [];

      var firstName = String(row.First_Name || "").trim();
      var lastName = String(row.Last_Name || "").trim();

      REQUIRED_FIELDS.forEach(function(field) {
        var val = String(row[field] || "").trim();
        if (!val) rowIssues.push("missing " + field);
      });

      var centerId = String(row.Academy_Center_ID || "").trim();
      if (!centerId || !validCenterIds[centerId]) rowIssues.push("invalid or missing Academy_Center_ID '" + centerId + "'");

      var batchId = String(row.Academy_Batch_ID || "").trim();
      if (!batchId || !validBatches[batchId]) rowIssues.push("invalid or missing Academy_Batch_ID '" + batchId + "'");

      // Only meaningful if both IDs were individually valid — avoid a redundant/confusing message otherwise
      if (centerId && validCenterIds[centerId] && batchId && validBatches[batchId] && validBatches[batchId] !== centerId) {
        rowIssues.push("Batch '" + batchId + "' does not belong to Center '" + centerId + "'");
      }

      var studentId = String(row.Student_ID || "").trim();
      if (studentId && existingIds[studentId]) {
        rowIssues.push("Student_ID '" + studentId + "' already exists");
      }

      if (rowIssues.length > 0) {
        var label = (firstName || lastName) ? (firstName + " " + lastName).trim() : "unnamed";
        skipped.push("Row " + rowNum + " (" + label + "): " + rowIssues.join("; ") + ".");
        return;
      }

      if (!studentId) {
        studentId = generateNextStudentId(workingRoster);
      }
      existingIds[studentId] = true;
      workingRoster.push({ Student_ID: studentId }); // so next auto-generated ID accounts for this one

      newRows.push([
        studentId,
        firstName,
        lastName,
        row.DOB,
        row.Parent_Name,
        row.Parent_Email,
        row.Parent_Phone,
        centerId,
        batchId,
        row.Kit_Size_Shirt,
        row.Kit_Size_Shorts,
        row.Medical_Alert_Flags,
        row.Onboarding_Date,
        row.Status
      ]);
      importedCount++;
    });

    if (newRows.length > 0) {
      rosterSheet.getRange(rosterSheet.getLastRow() + 1, 1, newRows.length, newRows[0].length).setValues(newRows);
    }

   var summaryMessage = "";
    if (skipped.length === 1) {
      summaryMessage = "1 row was skipped due to missing or invalid data.";
    } else if (skipped.length > 1) {
      summaryMessage = skipped.length + " rows are missing required data or have invalid values.";
    }

    return {
      success: true,
      importedCount: importedCount,
      skippedCount: skipped.length,
      skippedDetails: skipped,
      summaryMessage: summaryMessage
    };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
/**
 * Returns every evaluation row in a single session tab, unfiltered by date.
 * Used by the "By Session" report view.
 */
function getSessionEvaluationReport(sessionTab, isDemoMode) {
  try {
    if (!sessionTab) return { success: false, error: "No session provided." };

    var targetWarehouseId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_SPOKE_EVALUATIONS_ID : GLOBAL_SYSTEM_CONFIG.SPOKE_EVALUATIONS_ID;
    var ss = SpreadsheetApp.openById(targetWarehouseId);
    var sheet = ss.getSheetByName(sessionTab);
    if (!sheet) return { success: false, error: "Session tab '" + sessionTab + "' not found." };

    var lastRow = sheet.getLastRow();
    var lastCol = sheet.getLastColumn();
    if (lastRow < 2 || lastCol < 1) {
      return { success: true, sessionTab: sessionTab, totalEvaluations: 0, evaluations: [] };
    }

    var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    var playerNameIdx = headers.indexOf("Player_Name");
    var assessDateIdx = headers.indexOf("Assessment_Date");
    var sessionDateIdx = headers.indexOf("Session_Date");
    var evalTypeIdx = headers.indexOf("Evaluation_Type");
    var isCustomTab = sessionTab.indexOf('CUSTOM_') === 0;

    var rows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
    var evaluations = [];

    rows.forEach(function(row) {
      var rawPlayerName = playerNameIdx !== -1 ? String(row[playerNameIdx] || "").trim() : "";
      if (!rawPlayerName) return; // skip fully blank rows

      var displayName = rawPlayerName.replace(/\s*\([^)]*\)\s*$/, "").trim();

      var rawDate = (assessDateIdx !== -1 && row[assessDateIdx]) ? row[assessDateIdx]
                   : (sessionDateIdx !== -1 ? row[sessionDateIdx] : null);
      var dateStr = "";
      if (rawDate instanceof Date) {
        dateStr = Utilities.formatDate(rawDate, GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "yyyy-MM-dd");
      } else if (rawDate) {
        dateStr = String(rawDate).substring(0, 10);
      }

      var evalType = evalTypeIdx !== -1 ? String(row[evalTypeIdx] || "") : (isCustomTab ? "Custom" : "");
      var isTrial = evalType.toLowerCase() === "trial";

      var rowObject = {};
      headers.forEach(function(header, i) {
        var val = row[i];
        if (val === "" || val === undefined || val === null) return;
        if (val instanceof Date) {
          val = Utilities.formatDate(val, GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "yyyy-MM-dd");
        }
        rowObject[header] = val;
      });

      evaluations.push({
        studentName: displayName,
        sessionTab: sessionTab,
        evaluationType: evalType,
        evaluationDate: dateStr,
        matchConfidence: isCustomTab
          ? "Unverified (Custom session)"
          : (isTrial ? "Unverified (Trial)" : "Verified (Roster-linked)"),
        data: rowObject
      });
    });

    evaluations.sort(function(a, b) { return a.studentName.localeCompare(b.studentName); });

    return {
      success: true,
      sessionTab: sessionTab,
      totalEvaluations: evaluations.length,
      evaluations: evaluations
    };
  } catch (error) {
    return { success: false, error: error.toString() };
  }

}


// ========================================================================
// 🔑 LIVE MODE — SELF-SERVICE PASSWORD RESET (OTP FLOW)
// Uses Reset_OTP (col F) and Reset_OTP_Expiry (col G) in IAM_Registry.
// Live mode ONLY — Demo mode never calls these.
// ========================================================================

function requestPasswordResetOTP(email) {
  try {
    var vaultId = GLOBAL_SYSTEM_CONFIG.CONFIG_IAM_MASTER_ID;
    var sheet = SpreadsheetApp.openById(vaultId).getSheetByName("IAM_Registry");
    var data = sheet.getDataRange().getValues();
    var searchEmail = (email || "").toLowerCase().trim();

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).toLowerCase().trim() === searchEmail) {
        if (String(data[i][1]).trim() !== "Active") {
          return { success: false, error: "Profile Status: Suspended. Contact System Administrator." };
        }

        var otp = Math.floor(100000 + Math.random() * 900000).toString(); 
        var expiry = new Date(new Date().getTime() + 10 * 60 * 1000); // 10 min validity

        sheet.getRange(i + 1, 6).setValue(otp);     // Column F
        sheet.getRange(i + 1, 7).setValue(expiry);  // Column G
        SpreadsheetApp.flush();

        MailApp.sendEmail({
          to: searchEmail,
          subject: "Kemp FC Academy Portal — Password Reset Code",
          htmlBody: "<p>Your password reset code is:</p><h2>" + otp + "</h2>" +
                     "<p>This code expires in 10 minutes. If you didn't request this, you can ignore this email.</p>"
        });

        return { success: true, message: "A reset code has been sent to your email." };
      }
    }
    return { success: false, error: "Profile handle not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function verifyOTPAndSetNewPassword(email, typedOTP, newPassword) {
  try {
    var vaultId = GLOBAL_SYSTEM_CONFIG.CONFIG_IAM_MASTER_ID;
    var sheet = SpreadsheetApp.openById(vaultId).getSheetByName("IAM_Registry");
    var data = sheet.getDataRange().getValues();
    var searchEmail = (email || "").toLowerCase().trim();

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).toLowerCase().trim() === searchEmail) {
        var storedOTP = String(data[i][5] || "").trim();
        var expiry = data[i][6];

        if (!storedOTP) {
          return { isAuthenticated: false, error: "No reset request found. Please request a new code." };
        }
        if (!(expiry instanceof Date) || new Date() > expiry) {
          return { isAuthenticated: false, error: "This code has expired. Please request a new one." };
        }
        if (storedOTP !== String(typedOTP).trim()) {
          return { isAuthenticated: false, error: "Incorrect reset code." };
        }

        sheet.getRange(i + 1, 3).setValue(hashPasswordString(newPassword)); // Plain_Password (now stores hash)
        sheet.getRange(i + 1, 6).setValue("");           // clear OTP
        sheet.getRange(i + 1, 7).setValue("");           // clear expiry
        sheet.getRange(i + 1, 5).setValue(new Date());   // Last_Login_Date
        SpreadsheetApp.flush();

        return { isAuthenticated: true, verifiedEmail: searchEmail };
      }
    }
    return { isAuthenticated: false, error: "Profile handle not found." };
  } catch (error) {
    return { isAuthenticated: false, error: error.toString() };
  }
}
// ========================================================================
// 📜 TERMS & CONDITIONS — PDF GENERATION
// ========================================================================

function getTermsAndConditionsPDF() {
  try {
    var html = buildTermsHtmlDocument();
    var blob = Utilities.newBlob(html, "text/html", "Kemp_FC_Terms_and_Conditions.html").getAs("application/pdf");
    return {
      success: true,
      base64Data: Utilities.base64Encode(blob.getBytes()),
      fileName: "Kemp_FC_Terms_and_Conditions.pdf"
    };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function buildTermsHtmlDocument() {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
    body { font-family: Arial, sans-serif; padding: 30px; color:#1e293b; font-size:12px; line-height:1.6; }
    h1 { color:#cc0000; font-size:20px; margin-bottom:2px; }
    h3 { font-size:11px; color:#64748b; margin-top:0; margin-bottom:18px; text-transform:uppercase; letter-spacing:0.5px; }
    h2 { font-size:13px; margin-top:18px; margin-bottom:6px; color:#0f172a; border-bottom:1px solid #e2e8f0; padding-bottom:3px; }
    p { margin:4px 0 10px 0; }
  </style></head><body>
  <h1>Kemp FC Academy</h1>
  <h3>Terms and Conditions</h3>

  <h2>Purpose and Acceptance</h2>
  <p>These Terms and Conditions govern enrollment, participation, coaching, facilities usage, fee payments, attendance, and player conduct for students enrolled in Kemp FC Academy training programmes. By registering a student, the student and parent or legal guardian agree to comply with these Terms and Conditions.</p>

  <h2>Registration and Enrollment</h2>
  <p>Enrollment is confirmed only after submission of the required registration details, supporting documents, and payment of applicable registration or programme fees. The Academy may refuse, suspend, or cancel enrollment where information provided is incomplete, inaccurate, or where continued participation is not considered appropriate for safety, discipline, or operational reasons.</p>

  <h2>Fees and Payment</h2>
  <p>All fees must be paid on or before the due date communicated by the Academy. If fees remain unpaid for more than one week after the due date, a late fee of Rs. 500 per day will apply until the outstanding amount is fully paid.</p>
  <p>The Academy reserves the right to suspend training access, deny participation in sessions, matches, events, or withhold renewals and certificates until all outstanding dues, including late fees, are cleared. Fees paid are non-refundable except where the Academy expressly confirms otherwise in writing.</p>

  <h2>Refunds and Unused Sessions</h2>
  <p>Refunds will be provided only if the player is relocating to a location that is more than 15 kilometres away from any Kemp FC Academy centre. The Academy may require reasonable proof of relocation before processing any refund request.</p>
  <p>In all other cases, refunds will not be provided for unused paid sessions. Where a player has paid for sessions that have not been used, the Academy may issue a voucher in digital or paper form for the value of the unused sessions.</p>
  <p>Any such voucher must be used within 24 months from the date of issue and may be redeemed at any Kemp FC Academy centre, subject to programme availability and applicable scheduling procedures at the chosen centre. Vouchers are non-cash, non-interest bearing, and may not be exchanged for cash except where the Academy expressly agrees otherwise in writing or where required by applicable law.</p>

  <h2>Attendance and Punctuality</h2>
  <p>Students are expected to attend sessions regularly and arrive on time in proper training attire with required equipment, including appropriate footwear, shin guards, and water. Repeated lateness, absenteeism, or early departure may affect player development opportunities, squad placement, and eligibility for internal assessments, matches, or special programmes.</p>
  <p>Parents and students must inform the Academy in advance whenever a student will miss a session, except in emergencies. The Academy may maintain attendance records for administration, planning, and player development purposes.</p>

  <h2>Compensatory Sessions</h2>
  <p>Compensatory sessions are not automatic and are subject to scheduling availability, batch capacity, and approval by the Academy. Compensatory sessions will be allowed only for: examinations, planned travel, school or college attendance conflicts, or medical issues (with valid medical certificates or a doctor's letter).</p>
  <p>For examinations, travel, and school or college attendance conflicts, no more than 4 sessions, equivalent to two weeks of absence, may be compensated in any one quarter. Requests should be made within a reasonable time and may lapse if not scheduled within the period specified by the Academy.</p>
  <p>Medical-related compensatory sessions will be considered only on submission of satisfactory medical documentation. The Academy may request additional information where required to assess the request.</p>

  <h2>Breaks and Re-registration</h2>
  <p>If a student misses more than 4 sessions, equivalent to two weekends, in a row, the student will be considered to be on a break. During a break, the Academy is not obliged to hold the student's preferred slot, batch placement, coach allocation, or any promotional pricing unless expressly confirmed otherwise.</p>
  <p>If the break continues for more than one month, the student must pay the applicable re-registration fee before resuming sessions. Rejoining will be subject to seat availability, current fee structures, and any updated Academy policies in force at that time.</p>

  <h2>Medical Fitness and Injury</h2>
  <p>Students should participate only when medically fit to train. Parents or guardians must disclose any injury, medical condition, allergy, medication requirement, or physical limitation that may affect safe participation.</p>
  <p>The Academy, its coaches, staff, and affiliates are not responsible for complications arising from undisclosed medical conditions. In the event of illness or injury during training, the Academy may provide basic first response and contact the parent or guardian or emergency contact as necessary.</p>

  <h2>Safety and Risk Acknowledgement</h2>
  <p>Football is a physical sport that carries inherent risks, including accidental injury, falls, collisions, and other incidents that may occur during training, matches, travel, or related activities. By participating, the student and parent or guardian acknowledge these risks and agree to follow all safety instructions issued by coaches and staff.</p>
  <p>The Academy may remove any student from a session if, in the Academy's view, the student is injured, unwell, improperly equipped, or behaving in a manner that creates a safety risk. Use of Academy premises and equipment must always be in accordance with staff instructions.</p>

  <h2>Code of Conduct</h2>
  <p>Students are expected to behave respectfully toward coaches, teammates, opponents, referees, staff, and other parents at all times. Abuse, bullying, discrimination, harassment, violence, damage to property, use of foul language, or disruptive conduct may lead to warning, suspension, or termination of enrolment.</p>
  <p>Parents and guardians are also expected to maintain appropriate behaviour on the sidelines and in all Academy communications. Coaching instructions, player selection decisions, and administrative policies must be respected.</p>

  <h2>Coaching and Programme Changes</h2>
  <p>The Academy may revise coaching groups, session schedules, venues, training plans, coaches, player pathways, and programme structures as reasonably required for operational, developmental, weather-related, safety, or logistical reasons. The Academy will try to communicate material changes in advance where practicable.</p>
  <p>Participation in training does not guarantee selection for matches, tournaments, trials, scholarships, or squads. Such decisions remain at the sole discretion of the Academy and coaching staff.</p>

  <h2>Weather and Unforeseen Disruptions</h2>
  <p>Training sessions may be rescheduled, relocated, modified, or cancelled due to rain, unsafe ground conditions, force majeure events, public restrictions, facility issues, coach unavailability, or other circumstances beyond the Academy's reasonable control. In such cases, the Academy may decide whether any make-up session, adjustment, or alternative arrangement is appropriate.</p>

  <h2>Photos, Videos, and Media</h2>
  <p>The Academy may take photographs or videos during training, matches, events, or related activities for coaching review, documentation, promotional use, and social media or website content, unless the parent or guardian has expressly notified the Academy in writing that consent is withheld. The Academy will use such content responsibly and in a manner consistent with the student's participation in Academy activities.</p>

  <h2>Personal Belongings</h2>
  <p>Students are responsible for their own belongings, including clothing, footwear, valuables, and equipment brought to the training venue. The Academy is not liable for loss, theft, or damage to personal property except where required by applicable law.</p>

  <h2>Termination and Suspension</h2>
  <p>The Academy may suspend or terminate a student's participation for non-payment of fees, repeated absence without communication, misconduct, unsafe behaviour, breach of these Terms and Conditions, or any situation where continued participation is not in the best interests of the student, other participants, or the Academy. In such cases, fees already paid may be forfeited unless the Academy decides otherwise.</p>

  <h2>Communication</h2>
  <p>Parents and students must ensure that the Academy has current contact details, including phone numbers, email addresses, and emergency contacts. Notices, reminders, schedule updates, and fee communications sent to the last provided contact details will be treated as duly communicated.</p>

  <h2>Governing Interpretation</h2>
  <p>These Terms and Conditions are intended to support safe, fair, and orderly functioning of the Academy. The Academy reserves the right to interpret and apply these Terms and Conditions in good faith and to update them from time to time, with revised versions taking effect once communicated to students and parents.</p>

  </body></html>`;
}
// 🔒 NEW: Password hashing helper (SHA-256, built into Apps Script — no external library needed)
function hashPasswordString(plainText) {
  var rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, plainText, Utilities.Charset.UTF_8);
  var hexHash = rawHash.map(function(byte) {
    var v = (byte < 0) ? byte + 256 : byte;
    return ("0" + v.toString(16)).slice(-2);
  }).join("");
  return "SHA256:" + hexHash; // prefixed so we can distinguish hashed vs legacy plain-text rows
}
// ========================================================================
// 🏢 CENTERS & BATCHES — MANAGE FACILITIES_MATRIX AND BATCHES_REGISTRY
// ========================================================================

function getCentersAndBatches(isDemoMode) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var facilities = parseSheetToObjects(hubSS.getSheetByName("Facilities_Matrix").getDataRange().getValues());
    var batches = parseSheetToObjects(hubSS.getSheetByName("Batches_Registry").getDataRange().getValues());
    return JSON.parse(JSON.stringify({ success: true, facilities: facilities, batches: batches }));
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function addNewCenter(payload) {
  try {
    var hubId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);

    var staffSheet = hubSS.getSheetByName("Staff_Registry");
    var staffObjects = parseSheetToObjects(staffSheet.getDataRange().getValues());
    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (payload.staffEmail || "").toLowerCase().trim();
    });
    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");
    if (!permissions.canManageStaff) {
      return { success: false, error: "You do not have permission to add a new center." };
    }

    var sheet = hubSS.getSheetByName("Facilities_Matrix");
    if (!sheet) return { success: false, error: "Facilities_Matrix tab not found." };

    var centerId = String(payload.centerId || "").trim();
    if (!centerId) return { success: false, error: "Center ID is required." };

    var existing = parseSheetToObjects(sheet.getDataRange().getValues());
    var alreadyExists = existing.some(function(f) { return String(f.Center_ID).trim() === centerId; });
    if (alreadyExists) return { success: false, error: "A center with ID '" + centerId + "' already exists." };

    var boundaryToken = "";
    if (payload.latitude && payload.longitude) {
      boundaryToken = payload.latitude + "," + payload.longitude;
    }

    var radiusMeters = Number(payload.geofenceRadiusMeters);
    if (isNaN(radiusMeters) || radiusMeters <= 0) radiusMeters = 500; // sensible default if left blank

    sheet.appendRow([
      centerId,
      payload.centerName || "",
      payload.cityRegion || "",
      payload.staticIpGateway || "",
      boundaryToken,
      radiusMeters
    ]);

    return { success: true, centerId: centerId };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
//batch registry
function addNewBatch(payload) {
  try {
    var hubId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);

    var staffSheet = hubSS.getSheetByName("Staff_Registry");
    var staffObjects = parseSheetToObjects(staffSheet.getDataRange().getValues());
    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (payload.staffEmail || "").toLowerCase().trim();
    });
    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");
    if (!permissions.canManageStaff) {
      return { success: false, error: "You do not have permission to add a new batch." };
    }

    var facilitySheet = hubSS.getSheetByName("Facilities_Matrix");
    var facilities = parseSheetToObjects(facilitySheet.getDataRange().getValues());
    var centerId = String(payload.centerId || "").trim();
    var centerExists = facilities.some(function(f) { return String(f.Center_ID).trim() === centerId; });
    if (!centerId || !centerExists) {
      return { success: false, error: "Please select a valid, existing Center." };
    }

    var sheet = hubSS.getSheetByName("Batches_Registry");
    if (!sheet) return { success: false, error: "Batches_Registry tab not found." };

    var batchId = String(payload.batchId || "").trim();
    if (!batchId) return { success: false, error: "Batch ID is required." };

    var existing = parseSheetToObjects(sheet.getDataRange().getValues());
    var alreadyExists = existing.some(function(b) { return String(b.Batch_ID).trim() === batchId; });
    if (alreadyExists) return { success: false, error: "A batch with ID '" + batchId + "' already exists." };

    sheet.appendRow([
      batchId,
      centerId,
      payload.batchName || "",
      payload.scheduledDays || "",
      payload.targetAgeGroup || ""
    ]);

    return { success: true, batchId: batchId };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
// ========================================================================
// 🏢 CENTERS & BATCHES — EDIT / DELETE
// ========================================================================

function updateCenter(payload) {
  try {
    var hubId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);

    var staffObjects = parseSheetToObjects(hubSS.getSheetByName("Staff_Registry").getDataRange().getValues());
    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (payload.staffEmail || "").toLowerCase().trim();
    });
    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");
    if (!permissions.canManageStaff) {
      return { success: false, error: "You do not have permission to edit centers." };
    }

    var sheet = hubSS.getSheetByName("Facilities_Matrix");
    if (!sheet) return { success: false, error: "Facilities_Matrix tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Center_ID");
    var nameIdx = headers.indexOf("Center_Name");
    var cityIdx = headers.indexOf("City_Region");
    var ipIdx = headers.indexOf("Static_IP_Gateway");
    var tokenIdx = headers.indexOf("Geographic_City_Boundary_Token");
    var radiusIdx = headers.indexOf("Geofence_Radius_Meters");

    var boundaryToken = "";
    if (payload.latitude && payload.longitude) {
      boundaryToken = payload.latitude + "," + payload.longitude;
    }

    var radiusMeters = Number(payload.geofenceRadiusMeters);
    if (isNaN(radiusMeters) || radiusMeters <= 0) radiusMeters = 500;

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(payload.centerId)) {
        var rowNum = r + 1;
        if (nameIdx !== -1) sheet.getRange(rowNum, nameIdx + 1).setValue(payload.centerName || "");
        if (cityIdx !== -1) sheet.getRange(rowNum, cityIdx + 1).setValue(payload.cityRegion || "");
        if (ipIdx !== -1) sheet.getRange(rowNum, ipIdx + 1).setValue(payload.staticIpGateway || "");
        if (tokenIdx !== -1) sheet.getRange(rowNum, tokenIdx + 1).setValue(boundaryToken);
        if (radiusIdx !== -1) sheet.getRange(rowNum, radiusIdx + 1).setValue(radiusMeters);
        return { success: true };
      }
    }
    return { success: false, error: "Center not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function deleteCenter(centerId, staffEmail, isDemoMode) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);

    var staffObjects = parseSheetToObjects(hubSS.getSheetByName("Staff_Registry").getDataRange().getValues());
    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (staffEmail || "").toLowerCase().trim();
    });
    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");
    if (!permissions.canManageStaff) {
      return { success: false, error: "You do not have permission to delete centers." };
    }

    var sheet = hubSS.getSheetByName("Facilities_Matrix");
    if (!sheet) return { success: false, error: "Facilities_Matrix tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Center_ID");

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(centerId)) {
        sheet.deleteRow(r + 1);
        return { success: true };
      }
    }
    return { success: false, error: "Center not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function updateBatch(payload) {
  try {
    var hubId = payload.isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);

    var staffObjects = parseSheetToObjects(hubSS.getSheetByName("Staff_Registry").getDataRange().getValues());
    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (payload.staffEmail || "").toLowerCase().trim();
    });
    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");
    if (!permissions.canManageStaff) {
      return { success: false, error: "You do not have permission to edit batches." };
    }

    var facilities = parseSheetToObjects(hubSS.getSheetByName("Facilities_Matrix").getDataRange().getValues());
    var centerExists = facilities.some(function(f) { return String(f.Center_ID).trim() === String(payload.centerId).trim(); });
    if (!payload.centerId || !centerExists) {
      return { success: false, error: "Please select a valid, existing Center." };
    }

    var sheet = hubSS.getSheetByName("Batches_Registry");
    if (!sheet) return { success: false, error: "Batches_Registry tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Batch_ID");
    var centerIdx = headers.indexOf("Center_ID");
    var nameIdx = headers.indexOf("Batch_Name");
    var daysIdx = headers.indexOf("Scheduled_Days");
    var ageIdx = headers.indexOf("Target_Age_Group");

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(payload.batchId)) {
        var rowNum = r + 1;
        if (centerIdx !== -1) sheet.getRange(rowNum, centerIdx + 1).setValue(payload.centerId || "");
        if (nameIdx !== -1) sheet.getRange(rowNum, nameIdx + 1).setValue(payload.batchName || "");
        if (daysIdx !== -1) sheet.getRange(rowNum, daysIdx + 1).setValue(payload.scheduledDays || "");
        if (ageIdx !== -1) sheet.getRange(rowNum, ageIdx + 1).setValue(payload.targetAgeGroup || "");
        return { success: true };
      }
    }
    return { success: false, error: "Batch not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function deleteBatch(batchId, staffEmail, isDemoMode) {
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);

    var staffObjects = parseSheetToObjects(hubSS.getSheetByName("Staff_Registry").getDataRange().getValues());
    var currentStaff = staffObjects.find(function(s) {
      return s.Email_Address && s.Email_Address.toString().toLowerCase().trim() === (staffEmail || "").toLowerCase().trim();
    });
    var permissions = getRolePermissions(currentStaff ? currentStaff.Role_Type : "");
    if (!permissions.canManageStaff) {
      return { success: false, error: "You do not have permission to delete batches." };
    }

    var sheet = hubSS.getSheetByName("Batches_Registry");
    if (!sheet) return { success: false, error: "Batches_Registry tab not found." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idIdx = headers.indexOf("Batch_ID");

    for (var r = 1; r < data.length; r++) {
      if (String(data[r][idIdx]) === String(batchId)) {
        sheet.deleteRow(r + 1);
        return { success: true };
      }
    }
    return { success: false, error: "Batch not found." };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
// ========================================================================
// ✉️ PARENT EMAIL NOTIFICATIONS — registration received / approved / rejected / waitlisted
// ========================================================================

// Demo mode uses fake parent emails, so emails are skipped there by default.
// Set this to true temporarily if you want to test the emails while in Demo mode.
const SEND_PARENT_EMAILS_IN_DEMO = false;

function escapeHtmlForEmail(value) {
  return String(value === undefined || value === null ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function formatEmailDate(value) {
  if (!value) return "";
  var d = (value instanceof Date) ? value : new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return Utilities.formatDate(d, GLOBAL_SYSTEM_CONFIG.GLOBAL_TIMEZONE, "dd MMM yyyy");
}

function lookupCenterAndBatchNames(centerId, batchId, isDemoMode) {
  var result = { centerName: centerId || "", batchName: batchId || "" };
  try {
    var hubId = isDemoMode ? GLOBAL_SYSTEM_CONFIG.DEMO_CORE_HUB_ID : GLOBAL_SYSTEM_CONFIG.CORE_HUB_ID;
    var hubSS = SpreadsheetApp.openById(hubId);
    var facilities = parseSheetToObjects(hubSS.getSheetByName("Facilities_Matrix").getDataRange().getValues());
    var batches = parseSheetToObjects(hubSS.getSheetByName("Batches_Registry").getDataRange().getValues());
    var c = facilities.find(function(f) { return String(f.Center_ID) === String(centerId); });
    var b = batches.find(function(x) { return String(x.Batch_ID) === String(batchId); });
    if (c && c.Center_Name) result.centerName = c.Center_Name;
    if (b && b.Batch_Name) result.batchName = b.Batch_Name;
  } catch (e) {
    Logger.log("Center/Batch name lookup failed: " + e.toString());
  }
  return result;
}

function buildParentEmailHtml(branding, headline, bodyHtml) {
  return '<div style="font-family:-apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, sans-serif; max-width:480px; margin:0 auto; padding:24px; background:' + branding.Color_Light + ';">' +
    '<div style="text-align:center; margin-bottom:20px;">' +
      (branding.Logo_URL ? '<img src="' + branding.Logo_URL + '" alt="' + escapeHtmlForEmail(branding.Academy_Name) + '" style="max-height:48px; margin-bottom:8px;">' : '') +
      '<h2 style="color:' + branding.Color_Primary + '; margin:0;">' + escapeHtmlForEmail(branding.Academy_Name) + '</h2>' +
    '</div>' +
    '<div style="background:white; border-radius:12px; padding:20px; border:1px solid ' + branding.Color_Border + ';">' +
      '<h3 style="margin-top:0; color:#1e293b;">' + headline + '</h3>' +
      bodyHtml +
    '</div>' +
    '<p style="text-align:center; font-size:11px; color:#94a3b8; margin-top:16px;">' + escapeHtmlForEmail(branding.Academy_Name) + ' Management Suite</p>' +
  '</div>';
}

/**
 * emailType: "received" | "approved" | "rejected" | "waitlisted"
 * app: object with Application_ID, Player_First_Name, Player_Last_Name, Parent_Name, Parent_Email,
 *      Target_Center_ID, Target_Batch_ID, Selected_Payment_Strategy, Preferred_Joining_Date
 * extra: optional { studentId }
 * Never throws — returns { success, skipped?, error? } so callers can ignore failures safely.
 */
function sendParentApplicationEmail(app, emailType, isDemoMode, extra) {
  try {
    if (isDemoMode && !SEND_PARENT_EMAILS_IN_DEMO) return { success: false, skipped: true };

    var to = String(app.Parent_Email || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { success: false, error: "No valid parent email on file." };

    var branding = getBrandingConfig("default");
    var names = lookupCenterAndBatchNames(app.Target_Center_ID, app.Target_Batch_ID, isDemoMode);
    var playerName = ((app.Player_First_Name || "") + " " + (app.Player_Last_Name || "")).trim();
    var parentName = escapeHtmlForEmail(app.Parent_Name || "Parent/Guardian");
    var safePlayer = escapeHtmlForEmail(playerName);
    var joiningDate = formatEmailDate(app.Preferred_Joining_Date);
    var studentId = extra && extra.studentId ? extra.studentId : "";

    var detailsHtml =
      '<div style="background:' + branding.Color_Light + '; border-radius:8px; padding:14px; margin:16px 0; font-size:14px; color:#1e293b; line-height:1.7;">' +
        '<div>Reference: <strong>' + escapeHtmlForEmail(app.Application_ID) + '</strong></div>' +
        '<div>Player: <strong>' + safePlayer + '</strong></div>' +
        '<div>Center: <strong>' + escapeHtmlForEmail(names.centerName) + '</strong></div>' +
        '<div>Batch: <strong>' + escapeHtmlForEmail(names.batchName) + '</strong></div>' +
        (joiningDate ? '<div>Preferred joining date: <strong>' + joiningDate + '</strong></div>' : '') +
        (studentId ? '<div>Student ID: <strong>' + escapeHtmlForEmail(studentId) + '</strong></div>' : '') +
      '</div>';

    var para = function(text) { return '<p style="font-size:14px; color:#334155; line-height:1.6;">' + text + '</p>'; };
    var subject, headline, bodyHtml;

    if (emailType === "received") {
      subject = branding.Academy_Name + " — Registration Received for " + playerName;
      headline = "Registration received";
      var paymentNote = (app.Selected_Payment_Strategy === "Pay_Now")
        ? "You chose to pay now. Our team will verify your payment and confirm."
        : "You chose to pay later. Our team will be in touch about payment.";
      bodyHtml = para("Dear " + parentName + ",") +
        para("Thank you for registering <strong>" + safePlayer + "</strong> with " + escapeHtmlForEmail(branding.Academy_Name) + ". We have received your application.") +
        detailsHtml + para(paymentNote) +
        para("Our team will review your application and you will receive another email once a decision has been made.");

    } else if (emailType === "approved") {
      subject = branding.Academy_Name + " — Application Approved for " + playerName;
      headline = "Application approved";
      bodyHtml = para("Dear " + parentName + ",") +
        para("We are pleased to confirm that the application for <strong>" + safePlayer + "</strong> has been <strong>approved</strong>. Welcome to " + escapeHtmlForEmail(branding.Academy_Name) + "!") +
        detailsHtml +
        para("Our team will contact you shortly with the next steps, including fee payment details.");

    } else if (emailType === "rejected") {
      subject = branding.Academy_Name + " — Application Update for " + playerName;
      headline = "Application update";
      bodyHtml = para("Dear " + parentName + ",") +
        para("Thank you for your interest in " + escapeHtmlForEmail(branding.Academy_Name) + ". Unfortunately, we are unable to offer a place to <strong>" + safePlayer + "</strong> at this time.") +
        detailsHtml +
        para("If you have any questions, please contact the academy directly.");

    } else if (emailType === "waitlisted") {
      subject = branding.Academy_Name + " — Application Waitlisted for " + playerName;
      headline = "You are on the waitlist";
      bodyHtml = para("Dear " + parentName + ",") +
        para("Thank you for registering <strong>" + safePlayer + "</strong>. The batch is currently full, so your application has been placed on our <strong>waitlist</strong>.") +
        detailsHtml +
        para("We will contact you as soon as a place becomes available.");

    } else {
      return { success: false, error: "Unknown email type: " + emailType };
    }

    MailApp.sendEmail({ to: to, subject: subject, htmlBody: buildParentEmailHtml(branding, headline, bodyHtml) });
    return { success: true };
  } catch (error) {
    Logger.log("Parent email failed (" + emailType + "): " + error.toString());
    return { success: false, error: error.toString() };
  }
}
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}