/**
 * Firestore Database Service
 * All database operations for TruthGuard AI
 */

const { db, FieldValue, Timestamp } = require("../config/firebase");

const COLLECTIONS = {
  USERS: "users",
  QUESTIONS: "questions",
  RESPONSES: "responses",
  CLAIMS: "claims",
  REPORTS: "reports",
  ADMIN_STATS: "adminStats",
};

// ─── User Operations ──────────────────────────────────────────────────────────

async function createUser(uid, userData) {
  await db.collection(COLLECTIONS.USERS).doc(uid).set({
    fullName: userData.fullName,
    email: userData.email,
    createdAt: FieldValue.serverTimestamp(),
    totalQuestions: 0,
    totalVerifications: 0,
    isAdmin: false,
  });
}

async function getUserById(uid) {
  const doc = await db.collection(COLLECTIONS.USERS).doc(uid).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

async function updateUserStats(uid, field) {
  const ref = db.collection(COLLECTIONS.USERS).doc(uid);
  const doc = await ref.get();
  if (!doc.exists) {
    await ref.set({
      fullName: "User",
      email: "",
      createdAt: FieldValue.serverTimestamp(),
      totalQuestions: 0,
      totalVerifications: 0,
      isAdmin: false,
    });
  }
  await ref.update({
    [field]: FieldValue.increment(1),
  });
}

// ─── Question Operations ──────────────────────────────────────────────────────

async function saveQuestion(userId, questionText) {
  const ref = await db.collection(COLLECTIONS.QUESTIONS).add({
    userId,
    question: questionText,
    createdAt: FieldValue.serverTimestamp(),
  });
  return ref.id;
}

async function getUserQuestions(userId, limit = 20, startAfter = null) {
  let query = db
    .collection(COLLECTIONS.QUESTIONS)
    .where("userId", "==", userId)
    .orderBy("createdAt", "desc")
    .limit(limit);

  if (startAfter) {
    const cursor = await db
      .collection(COLLECTIONS.QUESTIONS)
      .doc(startAfter)
      .get();
    query = query.startAfter(cursor);
  }

  const snapshot = await query.get();
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ─── Response Operations ──────────────────────────────────────────────────────

async function saveResponse(questionId, responseData) {
  const ref = await db.collection(COLLECTIONS.RESPONSES).add({
    questionId,
    response: responseData.response,
    reliabilityScore: responseData.reliabilityScore,
    hallucinationsCount: responseData.hallucinationsCount || 0,
    totalClaims: responseData.totalClaims || 0,
    verifiedClaims: responseData.verifiedClaims || 0,
    summary: responseData.summary || null,
    createdAt: FieldValue.serverTimestamp(),
  });
  return ref.id;
}

async function getResponseByQuestionId(questionId) {
  const snapshot = await db
    .collection(COLLECTIONS.RESPONSES)
    .where("questionId", "==", questionId)
    .limit(1)
    .get();
  return snapshot.empty
    ? null
    : { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
}

// ─── Claim Operations ─────────────────────────────────────────────────────────

async function saveClaims(responseId, claims) {
  const batch = db.batch();

  claims.forEach((claim) => {
    const ref = db.collection(COLLECTIONS.CLAIMS).doc();
    batch.set(ref, {
      responseId,
      claimText: claim.text,
      status: claim.status,
      confidenceScore: claim.confidenceScore,
      explanation: claim.explanation || "",
      verdict: claim.verdict || "",
      sources: claim.sources || [],
      type: claim.type || "fact",
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  await batch.commit();
}

async function getClaimsByResponseId(responseId) {
  const snapshot = await db
    .collection(COLLECTIONS.CLAIMS)
    .where("responseId", "==", responseId)
    .get();
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ─── Full History Query ───────────────────────────────────────────────────────

async function getUserHistory(userId, options = {}) {
  const { limit = 10, startDate, endDate } = options;

  try {
    let query = db
      .collection(COLLECTIONS.QUESTIONS)
      .where("userId", "==", userId)
      .orderBy("createdAt", "desc")
      .limit(limit);

    if (startDate) {
      query = query.where(
        "createdAt",
        ">=",
        Timestamp.fromDate(new Date(startDate)),
      );
    }
    if (endDate) {
      query = query.where(
        "createdAt",
        "<=",
        Timestamp.fromDate(new Date(endDate)),
      );
    }

    const questionsSnapshot = await query.get();
    const questions = questionsSnapshot.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));

    const enriched = await Promise.all(
      questions.map(async (q) => {
        const response = await getResponseByQuestionId(q.id);
        return { ...q, response };
      }),
    );

    return enriched;
  } catch (error) {
    if (error.code === 9) {
      console.warn("Firestore index not ready yet — returning empty history");
      return [];
    }
    throw error;
  }
}

// ─── Report Operations ────────────────────────────────────────────────────────

async function saveReport(responseId, pdfPath) {
  const ref = await db.collection(COLLECTIONS.REPORTS).add({
    responseId,
    pdfPath,
    createdAt: FieldValue.serverTimestamp(),
  });
  return ref.id;
}

// ─── Admin Statistics ─────────────────────────────────────────────────────────

async function getAdminStats() {
  try {
    const [usersSnap, questionsSnap, claimsSnap] = await Promise.all([
      db.collection(COLLECTIONS.USERS).count().get(),
      db.collection(COLLECTIONS.QUESTIONS).count().get(),
      db
        .collection(COLLECTIONS.CLAIMS)
        .where("status", "==", "hallucination")
        .count()
        .get(),
    ]);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentSnap = await db
      .collection(COLLECTIONS.QUESTIONS)
      .where("createdAt", ">=", Timestamp.fromDate(sevenDaysAgo))
      .count()
      .get();

    const responsesSnap = await db
      .collection(COLLECTIONS.RESPONSES)
      .orderBy("createdAt", "desc")
      .limit(5)
      .get();
    const recentResponses = responsesSnap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));

    const topUsersSnap = await db
      .collection(COLLECTIONS.USERS)
      .orderBy("totalQuestions", "desc")
      .limit(5)
      .get();
    const topUsers = topUsersSnap.docs.map((d) => ({
      id: d.id,
      fullName: d.data().fullName,
      email: d.data().email,
      totalQuestions: d.data().totalQuestions,
    }));

    return {
      totalUsers: usersSnap.data().count,
      totalQuestions: questionsSnap.data().count,
      totalHallucinations: claimsSnap.data().count,
      recentActivity: recentSnap.data().count,
      recentResponses,
      topUsers,
    };
  } catch (error) {
    console.error("Admin stats error:", error);
    return {
      totalUsers: 0,
      totalQuestions: 0,
      totalHallucinations: 0,
      recentActivity: 0,
      recentResponses: [],
      topUsers: [],
    };
  }
}

async function getAllUsers(limit = 50) {
  const snapshot = await db
    .collection(COLLECTIONS.USERS)
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

module.exports = {
  createUser,
  getUserById,
  updateUserStats,
  saveQuestion,
  getUserQuestions,
  saveResponse,
  getResponseByQuestionId,
  saveClaims,
  getClaimsByResponseId,
  getUserHistory,
  saveReport,
  getAdminStats,
  getAllUsers,
};
