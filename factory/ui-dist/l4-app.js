// \0rolldown/runtime.js
var e = Object.create, t = Object.defineProperty, n = Object.getOwnPropertyDescriptor, r = Object.getOwnPropertyNames, i = Object.getPrototypeOf, a = Object.prototype.hasOwnProperty, o = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), s = (e, i, o, s) => {
	if (i && typeof i == "object" || typeof i == "function") for (let c of r(i)) !a.call(e, c) && c !== o && (s = n(i, c), t(e, c, {
		get: s && s.get && !s.configurable ? s.get : () => i[c],
		enumerable: !s || s.enumerable
	}));
	return e;
}, c = (n, r, o) => (o = n == null ? {} : e(i(n)), s(r || !n || !n.__esModule || !a.call(n, "default") ? t(o, "default", {
	value: n,
	enumerable: !0
}) : o, n)), l = /* @__PURE__ */ o(((e) => {
	var t = Symbol.for("react.transitional.element"), n = Symbol.for("react.portal"), r = Symbol.for("react.fragment"), i = Symbol.for("react.strict_mode"), a = Symbol.for("react.profiler"), o = Symbol.for("react.consumer"), s = Symbol.for("react.context"), c = Symbol.for("react.forward_ref"), l = Symbol.for("react.suspense"), u = Symbol.for("react.memo"), d = Symbol.for("react.lazy"), f = Symbol.for("react.activity"), p = Symbol.for("react.view_transition"), m = Symbol.iterator;
	function h(e) {
		return typeof e != "object" || !e ? null : (e = m && e[m] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var g = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	}, _ = Object.assign, v = {};
	function y(e, t, n) {
		this.props = e, this.context = t, this.refs = v, this.updater = n || g;
	}
	y.prototype.isReactComponent = {}, y.prototype.setState = function(e, t) {
		if (typeof e != "object" && typeof e != "function" && e != null) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, e, t, "setState");
	}, y.prototype.forceUpdate = function(e) {
		this.updater.enqueueForceUpdate(this, e, "forceUpdate");
	};
	function b() {}
	b.prototype = y.prototype;
	function x(e, t, n) {
		this.props = e, this.context = t, this.refs = v, this.updater = n || g;
	}
	var S = x.prototype = new b();
	S.constructor = x, _(S, y.prototype), S.isPureReactComponent = !0;
	var C = Array.isArray;
	function w() {}
	var T = {
		H: null,
		A: null,
		T: null,
		S: null
	}, E = Object.prototype.hasOwnProperty;
	function D(e, n, r) {
		var i = r.ref;
		return {
			$$typeof: t,
			type: e,
			key: n,
			ref: i === void 0 ? null : i,
			props: r
		};
	}
	function O(e, t) {
		return D(e.type, t, e.props);
	}
	function k(e) {
		return typeof e == "object" && !!e && e.$$typeof === t;
	}
	function A(e) {
		var t = {
			"=": "=0",
			":": "=2"
		};
		return "$" + e.replace(/[=:]/g, function(e) {
			return t[e];
		});
	}
	var j = /\/+/g;
	function ee(e, t) {
		return typeof e == "object" && e && e.key != null ? A("" + e.key) : t.toString(36);
	}
	function M(e) {
		switch (e.status) {
			case "fulfilled": return e.value;
			case "rejected": throw e.reason;
			default: switch (typeof e.status == "string" ? e.then(w, w) : (e.status = "pending", e.then(function(t) {
				e.status === "pending" && (e.status = "fulfilled", e.value = t);
			}, function(t) {
				e.status === "pending" && (e.status = "rejected", e.reason = t);
			})), e.status) {
				case "fulfilled": return e.value;
				case "rejected": throw e.reason;
			}
		}
		throw e;
	}
	function N(e, r, i, a, o) {
		var s = typeof e;
		(s === "undefined" || s === "boolean") && (e = null);
		var c = !1;
		if (e === null) c = !0;
		else switch (s) {
			case "bigint":
			case "string":
			case "number":
				c = !0;
				break;
			case "object": switch (e.$$typeof) {
				case t:
				case n:
					c = !0;
					break;
				case d: return c = e._init, N(c(e._payload), r, i, a, o);
			}
		}
		if (c) return o = o(e), c = a === "" ? "." + ee(e, 0) : a, C(o) ? (i = "", c != null && (i = c.replace(j, "$&/") + "/"), N(o, r, i, "", function(e) {
			return e;
		})) : o != null && (k(o) && (o = O(o, i + (o.key == null || e && e.key === o.key ? "" : ("" + o.key).replace(j, "$&/") + "/") + c)), r.push(o)), 1;
		c = 0;
		var l = a === "" ? "." : a + ":";
		if (C(e)) for (var u = 0; u < e.length; u++) a = e[u], s = l + ee(a, u), c += N(a, r, i, s, o);
		else if (u = h(e), typeof u == "function") for (e = u.call(e), u = 0; !(a = e.next()).done;) a = a.value, s = l + ee(a, u++), c += N(a, r, i, s, o);
		else if (s === "object") {
			if (typeof e.then == "function") return N(M(e), r, i, a, o);
			throw r = String(e), Error("Objects are not valid as a React child (found: " + (r === "[object Object]" ? "object with keys {" + Object.keys(e).join(", ") + "}" : r) + "). If you meant to render a collection of children, use an array instead.");
		}
		return c;
	}
	function P(e, t, n) {
		if (e == null) return e;
		var r = [], i = 0;
		return N(e, r, "", "", function(e) {
			return t.call(n, e, i++);
		}), r;
	}
	function F(e) {
		if (e._status === -1) {
			var t = (0, e._result)();
			t.then(function(n) {
				(e._status === 0 || e._status === -1) && (e._status = 1, e._result = n, t.status === void 0 && (t.status = "fulfilled", t.value = n));
			}, function(n) {
				(e._status === 0 || e._status === -1) && (e._status = 2, e._result = n, t.status === void 0 && (t.status = "rejected", t.reason = n));
			}), e._status === -1 && (e._status = 0, e._result = t);
		}
		if (e._status === 1) return e._result.default;
		throw e._result;
	}
	var te = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	};
	function ne(e) {
		var t = T.T, n = {};
		n.types = t === null ? null : t.types, T.T = n;
		try {
			var r = e(), i = T.S;
			i !== null && i(n, r), typeof r == "object" && r && typeof r.then == "function" && r.then(w, te);
		} catch (e) {
			te(e);
		} finally {
			t !== null && n.types !== null && (t.types = n.types), T.T = t;
		}
	}
	function re(e) {
		var t = T.T;
		if (t !== null) {
			var n = t.types;
			n === null ? t.types = [e] : n.indexOf(e) === -1 && n.push(e);
		} else ne(re.bind(null, e));
	}
	var ie = {
		map: P,
		forEach: function(e, t, n) {
			P(e, function() {
				t.apply(this, arguments);
			}, n);
		},
		count: function(e) {
			var t = 0;
			return P(e, function() {
				t++;
			}), t;
		},
		toArray: function(e) {
			return P(e, function(e) {
				return e;
			}) || [];
		},
		only: function(e) {
			if (!k(e)) throw Error("React.Children.only expected to receive a single React element child.");
			return e;
		}
	};
	e.Activity = f, e.Children = ie, e.Component = y, e.Fragment = r, e.Profiler = a, e.PureComponent = x, e.StrictMode = i, e.Suspense = l, e.ViewTransition = p, e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = T, e.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(e) {
			return T.H.useMemoCache(e);
		}
	}, e.addTransitionType = re, e.cache = function(e) {
		return function() {
			return e.apply(null, arguments);
		};
	}, e.cacheSignal = function() {
		return null;
	}, e.cloneElement = function(e, t, n) {
		if (e == null) throw Error("The argument must be a React element, but you passed " + e + ".");
		var r = _({}, e.props), i = e.key;
		if (t != null) for (a in t.key !== void 0 && (i = "" + t.key), t) !E.call(t, a) || a === "key" || a === "__self" || a === "__source" || a === "ref" && t.ref === void 0 || (r[a] = t[a]);
		var a = arguments.length - 2;
		if (a === 1) r.children = n;
		else if (1 < a) {
			for (var o = Array(a), s = 0; s < a; s++) o[s] = arguments[s + 2];
			r.children = o;
		}
		return D(e.type, i, r);
	}, e.createContext = function(e) {
		return e = {
			$$typeof: s,
			_currentValue: e,
			_currentValue2: e,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		}, e.Provider = e, e.Consumer = {
			$$typeof: o,
			_context: e
		}, e;
	}, e.createElement = function(e, t, n) {
		var r, i = {}, a = null;
		if (t != null) for (r in t.key !== void 0 && (a = "" + t.key), t) E.call(t, r) && r !== "key" && r !== "__self" && r !== "__source" && (i[r] = t[r]);
		var o = arguments.length - 2;
		if (o === 1) i.children = n;
		else if (1 < o) {
			for (var s = Array(o), c = 0; c < o; c++) s[c] = arguments[c + 2];
			i.children = s;
		}
		if (e && e.defaultProps) for (r in o = e.defaultProps, o) i[r] === void 0 && (i[r] = o[r]);
		return D(e, a, i);
	}, e.createRef = function() {
		return { current: null };
	}, e.forwardRef = function(e) {
		return {
			$$typeof: c,
			render: e
		};
	}, e.isValidElement = k, e.lazy = function(e) {
		return {
			$$typeof: d,
			_payload: {
				_status: -1,
				_result: e
			},
			_init: F
		};
	}, e.memo = function(e, t) {
		return {
			$$typeof: u,
			type: e,
			compare: t === void 0 ? null : t
		};
	}, e.startTransition = ne, e.unstable_useCacheRefresh = function() {
		return T.H.useCacheRefresh();
	}, e.use = function(e) {
		return T.H.use(e);
	}, e.useActionState = function(e, t, n) {
		return T.H.useActionState(e, t, n);
	}, e.useCallback = function(e, t) {
		return T.H.useCallback(e, t);
	}, e.useContext = function(e) {
		return T.H.useContext(e);
	}, e.useDebugValue = function() {}, e.useDeferredValue = function(e, t) {
		return T.H.useDeferredValue(e, t);
	}, e.useEffect = function(e, t) {
		return T.H.useEffect(e, t);
	}, e.useEffectEvent = function(e) {
		return T.H.useEffectEvent(e);
	}, e.useId = function() {
		return T.H.useId();
	}, e.useImperativeHandle = function(e, t, n) {
		return T.H.useImperativeHandle(e, t, n);
	}, e.useInsertionEffect = function(e, t) {
		return T.H.useInsertionEffect(e, t);
	}, e.useLayoutEffect = function(e, t) {
		return T.H.useLayoutEffect(e, t);
	}, e.useMemo = function(e, t) {
		return T.H.useMemo(e, t);
	}, e.useOptimistic = function(e, t) {
		return T.H.useOptimistic(e, t);
	}, e.useReducer = function(e, t, n) {
		return T.H.useReducer(e, t, n);
	}, e.useRef = function(e) {
		return T.H.useRef(e);
	}, e.useState = function(e) {
		return T.H.useState(e);
	}, e.useSyncExternalStore = function(e, t, n) {
		return T.H.useSyncExternalStore(e, t, n);
	}, e.useTransition = function() {
		return T.H.useTransition();
	}, e.version = "19.3.1";
})), u = /* @__PURE__ */ o(((e, t) => {
	t.exports = l();
})), d = /* @__PURE__ */ o(((e) => {
	function t(e, t) {
		var n = e.length;
		for (e.push(t); 0 < n;) {
			var r = n - 1 >>> 1, a = e[r];
			if (0 < i(a, t)) e[r] = t, e[n] = a, n = r;
			else break;
		}
	}
	function n(e) {
		return e.length === 0 ? null : e[0];
	}
	function r(e) {
		if (e.length === 0) return null;
		var t = e[0], n = e.pop();
		if (n !== t) {
			e[0] = n;
			for (var r = 0, a = e.length, o = a >>> 1; r < o;) {
				var s = 2 * (r + 1) - 1, c = e[s], l = s + 1, u = e[l];
				if (0 > i(c, n)) l < a && 0 > i(u, c) ? (e[r] = u, e[l] = n, r = l) : (e[r] = c, e[s] = n, r = s);
				else if (l < a && 0 > i(u, n)) e[r] = u, e[l] = n, r = l;
				else break;
			}
		}
		return t;
	}
	function i(e, t) {
		var n = e.sortIndex - t.sortIndex;
		return n === 0 ? e.id - t.id : n;
	}
	if (e.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
		var a = performance;
		e.unstable_now = function() {
			return a.now();
		};
	} else {
		var o = Date, s = o.now();
		e.unstable_now = function() {
			return o.now() - s;
		};
	}
	var c = [], l = [], u = 1, d = null, f = 3, p = !1, m = !1, h = !1, g = !1, _ = typeof setTimeout == "function" ? setTimeout : null, v = typeof clearTimeout == "function" ? clearTimeout : null, y = typeof setImmediate < "u" ? setImmediate : null;
	function b(e) {
		for (var i = n(l); i !== null;) {
			if (i.callback === null) r(l);
			else if (i.startTime <= e) r(l), i.sortIndex = i.expirationTime, t(c, i);
			else break;
			i = n(l);
		}
	}
	function x(e) {
		if (h = !1, b(e), !m) {
			if (n(c) !== null) m = !0, S || (S = !0, O());
			else {
				var t = n(l);
				t !== null && j(x, t.startTime - e);
			}
		}
	}
	var S = !1, C = -1, w = 5, T = -1;
	function E() {
		return g ? !0 : !(e.unstable_now() - T < w);
	}
	function D() {
		if (g = !1, S) {
			var t = e.unstable_now();
			T = t;
			var i = !0;
			try {
				e: {
					m = !1, h && (h = !1, v(C), C = -1), p = !0;
					var a = f;
					try {
						t: {
							for (b(t), d = n(c); d !== null && !(d.expirationTime > t && E());) {
								var o = d.callback;
								if (typeof o == "function") {
									d.callback = null, f = d.priorityLevel;
									var s = o(d.expirationTime <= t);
									if (t = e.unstable_now(), typeof s == "function") {
										d.callback = s, b(t), i = !0;
										break t;
									}
									d === n(c) && r(c), b(t);
								} else r(c);
								d = n(c);
							}
							if (d !== null) i = !0;
							else {
								var u = n(l);
								u !== null && j(x, u.startTime - t), i = !1;
							}
						}
						break e;
					} finally {
						d = null, f = a, p = !1;
					}
					i = void 0;
				}
			} finally {
				i ? O() : S = !1;
			}
		}
	}
	var O;
	if (typeof y == "function") O = function() {
		y(D);
	};
	else if (typeof MessageChannel < "u") {
		var k = new MessageChannel(), A = k.port2;
		k.port1.onmessage = D, O = function() {
			A.postMessage(null);
		};
	} else O = function() {
		_(D, 0);
	};
	function j(t, n) {
		C = _(function() {
			t(e.unstable_now());
		}, n);
	}
	e.unstable_IdlePriority = 5, e.unstable_ImmediatePriority = 1, e.unstable_LowPriority = 4, e.unstable_NormalPriority = 3, e.unstable_Profiling = null, e.unstable_UserBlockingPriority = 2, e.unstable_cancelCallback = function(e) {
		e.callback = null;
	}, e.unstable_forceFrameRate = function(e) {
		0 > e || 125 < e ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : w = 0 < e ? Math.floor(1e3 / e) : 5;
	}, e.unstable_getCurrentPriorityLevel = function() {
		return f;
	}, e.unstable_next = function(e) {
		switch (f) {
			case 1:
			case 2:
			case 3:
				var t = 3;
				break;
			default: t = f;
		}
		var n = f;
		f = t;
		try {
			return e();
		} finally {
			f = n;
		}
	}, e.unstable_requestPaint = function() {
		g = !0;
	}, e.unstable_runWithPriority = function(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: e = 3;
		}
		var n = f;
		f = e;
		try {
			return t();
		} finally {
			f = n;
		}
	}, e.unstable_scheduleCallback = function(r, i, a) {
		var o = e.unstable_now();
		switch (typeof a == "object" && a ? (a = a.delay, a = typeof a == "number" && 0 < a ? o + a : o) : a = o, r) {
			case 1:
				var s = -1;
				break;
			case 2:
				s = 250;
				break;
			case 5:
				s = 0x3fffffff;
				break;
			case 4:
				s = 1e4;
				break;
			default: s = 5e3;
		}
		return s = a + s, r = {
			id: u++,
			callback: i,
			priorityLevel: r,
			startTime: a,
			expirationTime: s,
			sortIndex: -1
		}, a > o ? (r.sortIndex = a, t(l, r), n(c) === null && r === n(l) && (h ? (v(C), C = -1) : h = !0, j(x, a - o))) : (r.sortIndex = s, t(c, r), m || p || (m = !0, S || (S = !0, O()))), r;
	}, e.unstable_shouldYield = E, e.unstable_wrapCallback = function(e) {
		var t = f;
		return function() {
			var n = f;
			f = t;
			try {
				return e.apply(this, arguments);
			} finally {
				f = n;
			}
		};
	};
})), f = /* @__PURE__ */ o(((e, t) => {
	t.exports = d();
})), p = /* @__PURE__ */ o(((e) => {
	var t = u();
	function n(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function r() {}
	var i = {
		d: {
			f: r,
			r: function() {
				throw Error(n(522));
			},
			D: r,
			C: r,
			L: r,
			m: r,
			X: r,
			S: r,
			M: r
		},
		p: 0,
		findDOMNode: null
	}, a = Symbol.for("react.portal"), o = Symbol.for("react.recoverable"), s = Symbol.for("react.optimistic_key");
	function c(e, t, n) {
		var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
		return {
			$$typeof: a,
			key: r == null ? null : r === s ? s : "" + r,
			children: e,
			containerInfo: t,
			implementation: n
		};
	}
	var l = t.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	function d(e, t) {
		if (e === "font") return "";
		if (typeof t == "string") return t === "use-credentials" ? t : "";
	}
	e.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = i, e.browser = function(e) {
		return {
			$$typeof: o,
			_reason: e
		};
	}, e.createPortal = function(e, t) {
		var r = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
		if (!t || t.nodeType !== 1 && t.nodeType !== 9 && t.nodeType !== 11) throw Error(n(299));
		return c(e, t, null, r);
	}, e.flushSync = function(e) {
		var t = l.T, n = i.p;
		try {
			if (l.T = null, i.p = 2, e) return e();
		} finally {
			l.T = t, i.p = n, i.d.f();
		}
	}, e.preconnect = function(e, t) {
		typeof e == "string" && (t ? (t = t.crossOrigin, t = typeof t == "string" ? t === "use-credentials" ? t : "" : void 0) : t = null, i.d.C(e, t));
	}, e.prefetchDNS = function(e) {
		typeof e == "string" && i.d.D(e);
	}, e.preinit = function(e, t) {
		if (typeof e == "string" && t && typeof t.as == "string") {
			var n = t.as, r = d(n, t.crossOrigin), a = typeof t.integrity == "string" ? t.integrity : void 0, o = typeof t.fetchPriority == "string" ? t.fetchPriority : void 0;
			n === "style" ? i.d.S(e, typeof t.precedence == "string" ? t.precedence : void 0, {
				crossOrigin: r,
				integrity: a,
				fetchPriority: o
			}) : n === "script" && i.d.X(e, {
				crossOrigin: r,
				integrity: a,
				fetchPriority: o,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0
			});
		}
	}, e.preinitModule = function(e, t) {
		if (typeof e == "string") {
			if (typeof t == "object" && t) {
				if (t.as == null || t.as === "script") {
					var n = d(t.as, t.crossOrigin);
					i.d.M(e, {
						crossOrigin: n,
						integrity: typeof t.integrity == "string" ? t.integrity : void 0,
						nonce: typeof t.nonce == "string" ? t.nonce : void 0,
						fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0
					});
				}
			} else t ?? i.d.M(e);
		}
	}, e.preload = function(e, t) {
		if (typeof e == "string" && typeof t == "object" && t && typeof t.as == "string") {
			var n = t.as, r = d(n, t.crossOrigin);
			i.d.L(e, n, {
				crossOrigin: r,
				integrity: typeof t.integrity == "string" ? t.integrity : void 0,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0,
				type: typeof t.type == "string" ? t.type : void 0,
				fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0,
				referrerPolicy: typeof t.referrerPolicy == "string" ? t.referrerPolicy : void 0,
				imageSrcSet: typeof t.imageSrcSet == "string" ? t.imageSrcSet : void 0,
				imageSizes: typeof t.imageSizes == "string" ? t.imageSizes : void 0,
				media: typeof t.media == "string" ? t.media : void 0
			});
		}
	}, e.preloadModule = function(e, t) {
		if (typeof e == "string") {
			if (t) {
				var n = d(t.as, t.crossOrigin);
				i.d.m(e, {
					as: typeof t.as == "string" && t.as !== "script" ? t.as : void 0,
					crossOrigin: n,
					integrity: typeof t.integrity == "string" ? t.integrity : void 0,
					nonce: typeof t.nonce == "string" ? t.nonce : void 0,
					fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0
				});
			} else i.d.m(e);
		}
	}, e.requestFormReset = function(e) {
		i.d.r(e);
	}, e.unstable_batchedUpdates = function(e, t) {
		return e(t);
	}, e.useFormState = function(e, t, n) {
		return l.H.useFormState(e, t, n);
	}, e.useFormStatus = function() {
		return l.H.useHostTransitionStatus();
	}, e.version = "19.3.1";
})), m = /* @__PURE__ */ o(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = p();
})), h = /* @__PURE__ */ o(((e) => {
	var t = f(), n = u(), r = m();
	function i(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function a(e) {
		return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11);
	}
	function o(e) {
		for (var t = e, n = t; n && !n.alternate;) t = n, t.flags & 4098 && (e = t.return), n = t.return;
		for (; t.return;) t = t.return;
		return t.tag === 3 ? e : null;
	}
	function s(e) {
		if (e.tag === 13) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
		}
		return null;
	}
	function c(e) {
		if (e.tag === 31) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
		}
		return null;
	}
	function l(e) {
		if (o(e) !== e) throw Error(i(188));
	}
	function d(e) {
		var t = e.alternate;
		if (!t) {
			if (t = o(e), t === null) throw Error(i(188));
			return t === e ? e : null;
		}
		for (var n = e, r = t;;) {
			var a = n.return;
			if (a === null) break;
			var s = a.alternate;
			if (s === null) {
				if (r = a.return, r !== null) {
					n = r;
					continue;
				}
				break;
			}
			if (a.child === s.child) {
				for (s = a.child; s;) {
					if (s === n) return l(a), e;
					if (s === r) return l(a), t;
					s = s.sibling;
				}
				throw Error(i(188));
			}
			if (n.return !== r.return) n = a, r = s;
			else {
				for (var c = !1, u = a.child; u;) {
					if (u === n) {
						c = !0, n = a, r = s;
						break;
					}
					if (u === r) {
						c = !0, r = a, n = s;
						break;
					}
					u = u.sibling;
				}
				if (!c) {
					for (u = s.child; u;) {
						if (u === n) {
							c = !0, n = s, r = a;
							break;
						}
						if (u === r) {
							c = !0, r = s, n = a;
							break;
						}
						u = u.sibling;
					}
					if (!c) throw Error(i(189));
				}
			}
			if (n.alternate !== r) throw Error(i(190));
		}
		if (n.tag !== 3) throw Error(i(188));
		return n.stateNode.current === n ? e : t;
	}
	function p(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e;
		for (e = e.child; e !== null;) {
			if (t = p(e), t !== null) return t;
			e = e.sibling;
		}
		return null;
	}
	function h(e, t, n, r, i, a) {
		for (; e !== null;) {
			if ((e.tag === 5 || e.tag === 27 || e.tag === 6) && n(e, r, i, a) || (e.tag !== 22 || e.memoizedState === null) && (t || e.tag !== 5 && e.tag !== 27) && h(e.child, t, n, r, i, a)) return !0;
			e = e.sibling;
		}
		return !1;
	}
	function g(e) {
		for (e = e.return; e !== null;) {
			if (e.tag === 3 || e.tag === 5 || e.tag === 27) return e;
			e = e.return;
		}
		return null;
	}
	function _(e) {
		var t = !1;
		for (e = e.return; e !== null && (e.tag === 4 && (t = !0), e.tag !== 3 && e.tag !== 5 && e.tag !== 27);) e = e.return;
		return t;
	}
	function v(e) {
		var t = [null, null], n = g(e);
		return n === null || y(t, e, n.child, { foundSelf: !1 }), t;
	}
	function y(e, t, n, r) {
		for (; n !== null;) {
			if (n === t) r.foundSelf = !0;
			else if (n.tag === 5 || n.tag === 27 || n.tag === 6) {
				if (r.foundSelf) return e[1] = n, !0;
				e[0] = n;
			} else if ((n.tag !== 22 || n.memoizedState === null) && y(e, t, n.child, r)) return !0;
			n = n.sibling;
		}
		return !1;
	}
	function b(e) {
		switch (e.tag) {
			case 5:
			case 27:
			case 6: return e.stateNode;
			case 3: return e.stateNode.containerInfo;
			default: throw Error(i(559));
		}
	}
	var x = null, S = null;
	function C(e, t, n) {
		return e === n || e === t && (x = e, !0);
	}
	function w(e, t, n) {
		return e === n ? (S = e, !1) : e === t && (S !== null && (x = e), !0);
	}
	function T(e) {
		if (e === null) return null;
		do
			e = e === null ? null : e.return;
		while (e && e.tag !== 5 && e.tag !== 27 && e.tag !== 3);
		return e || null;
	}
	function E(e, t, n) {
		for (var r = 0, i = e; i; i = n(i)) r++;
		i = 0;
		for (var a = t; a; a = n(a)) i++;
		for (; 0 < r - i;) e = n(e), r--;
		for (; 0 < i - r;) t = n(t), i--;
		for (; r--;) {
			if (e === t || t !== null && e === t.alternate) return e;
			e = n(e), t = n(t);
		}
		return null;
	}
	var D = Object.assign, O = Symbol.for("react.element"), k = Symbol.for("react.transitional.element"), A = Symbol.for("react.portal"), j = Symbol.for("react.fragment"), ee = Symbol.for("react.strict_mode"), M = Symbol.for("react.profiler"), N = Symbol.for("react.consumer"), P = Symbol.for("react.context"), F = Symbol.for("react.forward_ref"), te = Symbol.for("react.suspense"), ne = Symbol.for("react.suspense_list"), re = Symbol.for("react.memo"), ie = Symbol.for("react.lazy"), ae = Symbol.for("react.activity"), oe = Symbol.for("react.legacy_hidden"), se = Symbol.for("react.memo_cache_sentinel"), ce = Symbol.for("react.view_transition"), le = Symbol.for("react.recoverable"), ue = Symbol.iterator;
	function de(e) {
		return typeof e != "object" || !e ? null : (e = ue && e[ue] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var fe = Symbol.for("react.client.reference");
	function pe(e) {
		if (e == null) return null;
		if (typeof e == "function") return e.$$typeof === fe ? null : e.displayName || e.name || null;
		if (typeof e == "string") return e;
		switch (e) {
			case j: return "Fragment";
			case M: return "Profiler";
			case ee: return "StrictMode";
			case te: return "Suspense";
			case ne: return "SuspenseList";
			case ae: return "Activity";
			case ce: return "ViewTransition";
		}
		if (typeof e == "object") switch (e.$$typeof) {
			case A: return "Portal";
			case P: return e.displayName || "Context";
			case N: return (e._context.displayName || "Context") + ".Consumer";
			case F:
				var t = e.render;
				return e = e.displayName, e ||= (e = t.displayName || t.name || "", e === "" ? "ForwardRef" : "ForwardRef(" + e + ")"), e;
			case re: return t = e.displayName || null, t === null ? pe(e.type) || "Memo" : t;
			case ie:
				t = e._payload, e = e._init;
				try {
					return pe(e(t));
				} catch {}
		}
		return null;
	}
	var me = Array.isArray, I = n.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, L = r.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, he = {
		pending: !1,
		data: null,
		method: null,
		action: null
	}, ge = [], _e = -1;
	function ve(e) {
		return { current: e };
	}
	function ye(e) {
		0 > _e || (e.current = ge[_e], ge[_e] = null, _e--);
	}
	function R(e, t) {
		_e++, ge[_e] = e.current, e.current = t;
	}
	var be = ve(null), xe = ve(null), Se = ve(null), Ce = ve(null);
	function we(e, t) {
		switch (R(Se, t), R(xe, e), R(be, null), t.nodeType) {
			case 9:
			case 11:
				e = (e = t.documentElement) && (e = e.namespaceURI) ? up(e) : 0;
				break;
			default: if (e = t.tagName, t = t.namespaceURI) t = up(t), e = dp(t, e);
			else switch (e) {
				case "svg":
					e = 1;
					break;
				case "math":
					e = 2;
					break;
				default: e = 0;
			}
		}
		ye(be), R(be, e);
	}
	function Te() {
		ye(be), ye(xe), ye(Se);
	}
	function Ee(e) {
		var t = e.memoizedState;
		t !== null && (sh._currentValue = t.memoizedState, R(Ce, e)), t = be.current;
		var n = dp(t, e.type);
		t !== n && (R(xe, e), R(be, n));
	}
	function De(e) {
		xe.current === e && (ye(be), ye(xe)), Ce.current === e && (ye(Ce), sh._currentValue = he);
	}
	var Oe, ke;
	function Ae(e) {
		if (Oe === void 0) try {
			throw Error();
		} catch (e) {
			var t = e.stack.trim().match(/\n( *(at )?)/);
			Oe = t && t[1] || "", ke = -1 < e.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < e.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + Oe + e + ke;
	}
	var je = !1;
	function z(e, t) {
		if (!e || je) return "";
		je = !0;
		var n = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			var r = { DetermineComponentFrameRoot: function() {
				try {
					if (t) {
						var n = function() {
							throw Error();
						};
						if (Object.defineProperty(n.prototype, "props", { set: function() {
							throw Error();
						} }), typeof Reflect == "object" && Reflect.construct) {
							try {
								Reflect.construct(n, []);
							} catch (e) {
								var r = e;
							}
							Reflect.construct(e, [], n);
						} else {
							try {
								n.call();
							} catch (e) {
								r = e;
							}
							n = !1;
							try {
								var i = Object.getOwnPropertyDescriptor(e.prototype, "props");
								Object.defineProperty(e.prototype, "props", {
									configurable: !0,
									set: function() {
										throw Error();
									}
								}), n = !0, new e();
							} finally {
								n && (i === void 0 ? delete e.prototype.props : Object.defineProperty(e.prototype, "props", i));
							}
						}
					} else {
						try {
							throw Error();
						} catch (e) {
							r = e;
						}
						(n = e()) && typeof n.catch == "function" && n.catch(function() {});
					}
				} catch (e) {
					if (e && r && typeof e.stack == "string") return [e.stack, r.stack];
				}
				return [null, null];
			} };
			r.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
			var i = Object.getOwnPropertyDescriptor(r.DetermineComponentFrameRoot, "name");
			i && i.configurable && Object.defineProperty(r.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
			var a = r.DetermineComponentFrameRoot(), o = a[0], s = a[1];
			if (o && s) {
				var c = o.split("\n"), l = s.split("\n");
				for (i = r = 0; r < c.length && !c[r].includes("DetermineComponentFrameRoot");) r++;
				for (; i < l.length && !l[i].includes("DetermineComponentFrameRoot");) i++;
				if (r === c.length || i === l.length) for (r = c.length - 1, i = l.length - 1; 1 <= r && 0 <= i && c[r] !== l[i];) i--;
				for (; 1 <= r && 0 <= i; r--, i--) if (c[r] !== l[i]) {
					if (r !== 1 || i !== 1) do
						if (r--, i--, 0 > i || c[r] !== l[i]) {
							var u = "\n" + c[r].replace(" at new ", " at ");
							return e.displayName && u.includes("<anonymous>") && (u = u.replace("<anonymous>", e.displayName)), u;
						}
					while (1 <= r && 0 <= i);
					break;
				}
			}
		} finally {
			je = !1, Error.prepareStackTrace = n;
		}
		return (n = e ? e.displayName || e.name : "") ? Ae(n) : "";
	}
	function Me(e, t) {
		switch (e.tag) {
			case 26:
			case 27:
			case 5: return Ae(e.type);
			case 16: return Ae("Lazy");
			case 13: return e.child !== t && t !== null ? Ae("Suspense Fallback") : Ae("Suspense");
			case 19: return Ae("SuspenseList");
			case 0:
			case 15: return z(e.type, !1);
			case 11: return z(e.type.render, !1);
			case 1: return z(e.type, !0);
			case 31: return Ae("Activity");
			case 30: return Ae("ViewTransition");
			default: return "";
		}
	}
	function Ne(e) {
		try {
			var t = "", n = null;
			do
				t += Me(e, n), n = e, e = e.return;
			while (e);
			return t;
		} catch (e) {
			return "\nError generating stack: " + e.message + "\n" + e.stack;
		}
	}
	var Pe = Object.prototype.hasOwnProperty, Fe = t.unstable_scheduleCallback, Ie = t.unstable_cancelCallback, Le = t.unstable_shouldYield, Re = t.unstable_requestPaint, ze = t.unstable_now, Be = t.unstable_getCurrentPriorityLevel, Ve = t.unstable_ImmediatePriority, He = t.unstable_UserBlockingPriority, Ue = t.unstable_NormalPriority, We = t.unstable_LowPriority, Ge = t.unstable_IdlePriority, Ke = t.log, qe = t.unstable_setDisableYieldValue, Je = null, Ye = null;
	function Xe(e) {
		if (typeof Ke == "function" && qe(e), Ye && typeof Ye.setStrictMode == "function") try {
			Ye.setStrictMode(Je, e);
		} catch {}
	}
	var Ze = Math.clz32 ? Math.clz32 : et, Qe = Math.log, $e = Math.LN2;
	function et(e) {
		return e >>>= 0, e === 0 ? 32 : 31 - (Qe(e) / $e | 0) | 0;
	}
	var tt = 256, nt = 262144, rt = 4194304;
	function it(e) {
		var t = e & 42;
		if (t !== 0) return t;
		switch (e & -e) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64: return 64;
			case 128: return 128;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072: return e & -e;
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return e & 3932160;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return e & 62914560;
			case 67108864: return 67108864;
			case 0x8000000: return 0x8000000;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 0x40000000: return 0;
			default: return e;
		}
	}
	function at(e, t, n) {
		var r = e.pendingLanes;
		if (r === 0) return 0;
		var i = 0, a = e.suspendedLanes, o = e.pingedLanes;
		e = e.warmLanes;
		var s = r & 0x7ffffff;
		return s === 0 ? (s = r & ~a, s === 0 ? o === 0 ? n || (n = r & ~e, n !== 0 && (i = it(n))) : i = it(o) : i = it(s)) : (r = s & ~a, r === 0 ? (o &= s, o === 0 ? n || (n = s & ~e, n !== 0 && (i = it(n))) : i = it(o)) : i = it(r)), i === 0 ? 0 : t !== 0 && t !== i && (t & a) === 0 && (a = i & -i, n = t & -t, a >= n || a === 32 && n & 4194048) ? t : i;
	}
	function ot(e, t) {
		return (e.pendingLanes & ~(e.suspendedLanes & ~e.pingedLanes) & t) === 0;
	}
	function st(e, t) {
		t & 8 && (t |= t & 32);
		var n = e.entangledLanes;
		if (n !== 0) for (e = e.entanglements, n &= t; 0 < n;) {
			var r = 31 - Ze(n), i = 1 << r;
			t |= e[r], n &= ~i;
		}
		return t;
	}
	function ct(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 4:
			case 8:
			case 64: return t + 250;
			case 16:
			case 32:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return t + 5e3;
			default: return -1;
		}
	}
	function lt() {
		var e = rt;
		return rt <<= 1, !(rt & 62914560) && (rt = 4194304), e;
	}
	function ut(e) {
		for (var t = [], n = 0; 31 > n; n++) t.push(e);
		return t;
	}
	function dt(e, t) {
		e.pendingLanes |= t, t !== 268435456 && (e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0);
	}
	function ft(e, t, n, r, i, a) {
		var o = e.pendingLanes;
		e.pendingLanes = n, e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0, e.expiredLanes &= n, e.entangledLanes &= n, e.errorRecoveryDisabledLanes &= n, e.shellSuspendCounter = 0;
		var s = e.entanglements, c = e.expirationTimes, l = e.hiddenUpdates;
		for (n = o & ~n; 0 < n;) {
			var u = 31 - Ze(n), d = 1 << u;
			s[u] = 0, c[u] = -1;
			var f = l[u];
			if (f !== null) for (l[u] = null, u = 0; u < f.length; u++) {
				var p = f[u];
				p !== null && (p.lane &= -536870913);
			}
			n &= ~d;
		}
		r !== 0 && pt(e, r, 0), a !== 0 && i === 0 && e.tag !== 0 && (e.suspendedLanes |= a & ~(o & ~t));
	}
	function pt(e, t, n) {
		e.pendingLanes |= t, e.suspendedLanes &= ~t;
		var r = 31 - Ze(t);
		e.entangledLanes |= t, e.entanglements[r] = e.entanglements[r] | 0x40000000 | n & 261930;
	}
	function mt(e, t) {
		var n = e.entangledLanes |= t;
		for (e = e.entanglements; n;) {
			var r = 31 - Ze(n), i = 1 << r;
			i & t | e[r] & t && (e[r] |= t), n &= ~i;
		}
	}
	function ht(e, t) {
		var n = t & -t;
		return n = n & 42 ? 1 : gt(n), (n & (e.suspendedLanes | t)) === 0 ? n : 0;
	}
	function gt(e) {
		switch (e) {
			case 2:
				e = 1;
				break;
			case 8:
				e = 4;
				break;
			case 32:
				e = 16;
				break;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152:
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
				e = 128;
				break;
			case 268435456:
				e = 0x8000000;
				break;
			default: e = 0;
		}
		return e;
	}
	function _t(e) {
		return e &= -e, 2 < e ? 8 < e ? e & 0x7ffffff ? 32 : 268435456 : 8 : 2;
	}
	function vt() {
		var e = L.p;
		return e === 0 ? (e = window.event, e === void 0 ? 32 : Ch(e.type)) : e;
	}
	function yt(e, t) {
		var n = L.p;
		try {
			return L.p = e, t();
		} finally {
			L.p = n;
		}
	}
	var bt = Math.random().toString(36).slice(2), xt = "__reactFiber$" + bt, St = "__reactProps$" + bt, Ct = "__reactContainer$" + bt, wt = "__reactEvents$" + bt, Tt = "__reactListeners$" + bt, Et = "__reactHandles$" + bt, Dt = "__reactResources$" + bt, Ot = "__reactMarker$" + bt, kt = "__reactLoad$" + bt;
	function At(e) {
		delete e[xt], delete e[St], delete e[Tt], delete e[Et];
	}
	function jt(e) {
		var t;
		if (t = e[xt]) return t;
		for (var n = e.parentNode; n;) {
			if (t = n[Ct] || n[xt]) {
				if (n = t.alternate, t.child !== null || n !== null && n.child !== null) for (e = fm(e); e !== null;) {
					if (n = e[xt]) return n;
					e = fm(e);
				}
				return t;
			}
			e = n, n = e.parentNode;
		}
		return null;
	}
	function Mt(e) {
		if (e = e[xt] || e[Ct]) {
			var t = e.tag;
			if (t === 5 || t === 6 || t === 13 || t === 31 || t === 26 || t === 27 || t === 3) return e;
		}
		return null;
	}
	function Nt(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e.stateNode;
		throw Error(i(33));
	}
	function Pt(e) {
		var t = e[Dt];
		return t ||= e[Dt] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		}, t;
	}
	function Ft(e) {
		e[Ot] = !0;
	}
	function It(e) {
		e[kt] = void 0;
	}
	var Lt = /* @__PURE__ */ new Set(), Rt = {};
	function zt(e, t) {
		Bt(e, t), Bt(e + "Capture", t);
	}
	function Bt(e, t) {
		for (Rt[e] = t, e = 0; e < t.length; e++) Lt.add(t[e]);
	}
	var Vt = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"), Ht = {}, Ut = {};
	function Wt(e) {
		return Pe.call(Ut, e) ? !0 : Pe.call(Ht, e) ? !1 : Vt.test(e) ? Ut[e] = !0 : (Ht[e] = !0, !1);
	}
	var B = !1;
	function Gt() {
		var e = B;
		return B = !1, e;
	}
	function Kt(e, t, n) {
		if (Wt(t)) {
			if (n === null) e.removeAttribute(t);
			else {
				switch (typeof n) {
					case "undefined":
					case "function":
					case "symbol":
						e.removeAttribute(t);
						return;
					case "boolean":
						var r = t.toLowerCase().slice(0, 5);
						if (r !== "data-" && r !== "aria-") {
							e.removeAttribute(t);
							return;
						}
				}
				e.setAttribute(t, n);
			}
		}
	}
	function qt(e, t, n) {
		if (n === null) e.removeAttribute(t);
		else {
			switch (typeof n) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(t);
					return;
			}
			e.setAttribute(t, n);
		}
	}
	function Jt(e, t, n, r) {
		if (r === null) e.removeAttribute(n);
		else {
			switch (typeof r) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(n);
					return;
			}
			e.setAttributeNS(t, n, r);
		}
	}
	function Yt(e) {
		switch (typeof e) {
			case "bigint":
			case "boolean":
			case "number":
			case "string":
			case "undefined":
			case "object": return e;
			default: return "";
		}
	}
	function Xt(e) {
		var t = e.type;
		return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
	}
	function Zt(e, t, n) {
		var r = Object.getOwnPropertyDescriptor(e.constructor.prototype, t);
		if (!e.hasOwnProperty(t) && r !== void 0 && typeof r.get == "function" && typeof r.set == "function") {
			var i = r.get, a = r.set;
			return Object.defineProperty(e, t, {
				configurable: !0,
				get: function() {
					return i.call(this);
				},
				set: function(e) {
					n = "" + e, a.call(this, e);
				}
			}), Object.defineProperty(e, t, { enumerable: r.enumerable }), {
				getValue: function() {
					return n;
				},
				setValue: function(e) {
					n = "" + e;
				},
				stopTracking: function() {
					e._valueTracker = null, delete e[t];
				}
			};
		}
	}
	function Qt(e) {
		if (!e._valueTracker) {
			var t = Xt(e) ? "checked" : "value";
			e._valueTracker = Zt(e, t, "" + e[t]);
		}
	}
	function $t(e) {
		if (!e) return !1;
		var t = e._valueTracker;
		if (!t) return !0;
		var n = t.getValue(), r = "";
		return e && (r = Xt(e) ? e.checked ? "true" : "false" : e.value), e = r, e !== n && (t.setValue(e), !0);
	}
	var en = /[\n"\\]/g;
	function tn(e) {
		return e.replace(en, function(e) {
			return "\\" + e.charCodeAt(0).toString(16) + " ";
		});
	}
	function nn(e, t, n, r, i, a, o, s) {
		e.name = "", o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" ? e.type = o : e.removeAttribute("type"), t == null ? o !== "submit" && o !== "reset" || e.removeAttribute("value") : o === "number" ? (t === 0 && e.value === "" || e.value != t) && (e.value = "" + Yt(t)) : e.value !== "" + Yt(t) && (e.value = "" + Yt(t)), t == null ? n == null ? r != null && e.removeAttribute("value") : an(e, Yt(n)) : o === "number" && e.value == t ? an(e, Yt(e.value)) : an(e, Yt(t)), i == null && a != null && (e.defaultChecked = !!a), i != null && (e.checked = i && typeof i != "function" && typeof i != "symbol"), s != null && typeof s != "function" && typeof s != "symbol" && typeof s != "boolean" ? e.name = "" + Yt(s) : e.removeAttribute("name");
	}
	function rn(e, t, n, r, i, a, o, s) {
		if (a != null && typeof a != "function" && typeof a != "symbol" && typeof a != "boolean" && (e.type = a), t != null || n != null) {
			if (!(a !== "submit" && a !== "reset" || t != null)) {
				Qt(e);
				return;
			}
			n = n == null ? "" : "" + Yt(n), t = t == null ? n : "" + Yt(t), s || t === e.value || (e.value = t), e.defaultValue = t;
		}
		r ??= i, r = typeof r != "function" && typeof r != "symbol" && !!r, e.checked = s ? e.checked : !!r, e.defaultChecked = !!r, o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" && (e.name = o), Qt(e);
	}
	function an(e, t) {
		e.defaultValue !== "" + t && (e.defaultValue = "" + t);
	}
	function on(e, t, n, r) {
		if (e = e.options, t) {
			t = {};
			for (var i = 0; i < n.length; i++) t["$" + n[i]] = !0;
			for (n = 0; n < e.length; n++) i = t.hasOwnProperty("$" + e[n].value), e[n].selected !== i && (e[n].selected = i), i && r && (e[n].defaultSelected = !0);
		} else {
			for (n = "" + Yt(n), t = null, i = 0; i < e.length; i++) {
				if (e[i].value === n) {
					e[i].selected = !0, r && (e[i].defaultSelected = !0);
					return;
				}
				t !== null || e[i].disabled || (t = e[i]);
			}
			t !== null && (t.selected = !0);
		}
	}
	function sn(e, t, n) {
		t != null && (t = "" + Yt(t), t !== e.value && (e.value = t), n == null) ? e.defaultValue !== t && (e.defaultValue = t) : e.defaultValue = n == null ? "" : "" + Yt(n);
	}
	function cn(e, t, n, r) {
		if (t == null) {
			if (r != null) {
				if (n != null) throw Error(i(92));
				if (me(r)) {
					if (1 < r.length) throw Error(i(93));
					r = r[0];
				}
				n = r;
			}
			n ??= "", t = n;
		}
		n = Yt(t), e.defaultValue = n, r = e.textContent, r === n && r !== "" && r !== null && (e.value = r), Qt(e);
	}
	function ln(e, t) {
		if (t) {
			var n = e.firstChild;
			if (n && n === e.lastChild && n.nodeType === 3) {
				n.nodeValue = t;
				return;
			}
		}
		e.textContent = t;
	}
	var un = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function dn(e, t, n) {
		var r = t.indexOf("--") === 0;
		n == null || typeof n == "boolean" || n === "" ? r ? e.setProperty(t, "") : t === "float" ? e.cssFloat = "" : e[t] = "" : r ? e.setProperty(t, n) : typeof n != "number" || n === 0 || un.has(t) ? t === "float" ? e.cssFloat = n : e[t] = ("" + n).trim() : e[t] = n + "px";
	}
	function fn(e, t, n) {
		if (t != null && typeof t != "object") throw Error(i(62));
		if (e = e.style, n != null) {
			for (var r in n) !n.hasOwnProperty(r) || t != null && t.hasOwnProperty(r) || (r.indexOf("--") === 0 ? e.setProperty(r, "") : r === "float" ? e.cssFloat = "" : e[r] = "", B = !0);
			for (var a in t) r = t[a], t.hasOwnProperty(a) && n[a] !== r && (dn(e, a, r), B = !0);
		} else for (var o in t) t.hasOwnProperty(o) && dn(e, o, t[o]);
	}
	function pn(e) {
		if (e.indexOf("-") === -1) return !1;
		switch (e) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var mn = /* @__PURE__ */ new Map([
		["acceptCharset", "accept-charset"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"],
		["crossOrigin", "crossorigin"],
		["accentHeight", "accent-height"],
		["alignmentBaseline", "alignment-baseline"],
		["arabicForm", "arabic-form"],
		["baselineShift", "baseline-shift"],
		["capHeight", "cap-height"],
		["clipPath", "clip-path"],
		["clipRule", "clip-rule"],
		["colorInterpolation", "color-interpolation"],
		["colorInterpolationFilters", "color-interpolation-filters"],
		["colorProfile", "color-profile"],
		["colorRendering", "color-rendering"],
		["dominantBaseline", "dominant-baseline"],
		["enableBackground", "enable-background"],
		["fillOpacity", "fill-opacity"],
		["fillRule", "fill-rule"],
		["floodColor", "flood-color"],
		["floodOpacity", "flood-opacity"],
		["fontFamily", "font-family"],
		["fontSize", "font-size"],
		["fontSizeAdjust", "font-size-adjust"],
		["fontStretch", "font-stretch"],
		["fontStyle", "font-style"],
		["fontVariant", "font-variant"],
		["fontWeight", "font-weight"],
		["glyphName", "glyph-name"],
		["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
		["glyphOrientationVertical", "glyph-orientation-vertical"],
		["horizAdvX", "horiz-adv-x"],
		["horizOriginX", "horiz-origin-x"],
		["imageRendering", "image-rendering"],
		["letterSpacing", "letter-spacing"],
		["lightingColor", "lighting-color"],
		["markerEnd", "marker-end"],
		["markerMid", "marker-mid"],
		["markerStart", "marker-start"],
		["maskType", "mask-type"],
		["overlinePosition", "overline-position"],
		["overlineThickness", "overline-thickness"],
		["paintOrder", "paint-order"],
		["panose-1", "panose-1"],
		["pointerEvents", "pointer-events"],
		["renderingIntent", "rendering-intent"],
		["shapeRendering", "shape-rendering"],
		["stopColor", "stop-color"],
		["stopOpacity", "stop-opacity"],
		["strikethroughPosition", "strikethrough-position"],
		["strikethroughThickness", "strikethrough-thickness"],
		["strokeDasharray", "stroke-dasharray"],
		["strokeDashoffset", "stroke-dashoffset"],
		["strokeLinecap", "stroke-linecap"],
		["strokeLinejoin", "stroke-linejoin"],
		["strokeMiterlimit", "stroke-miterlimit"],
		["strokeOpacity", "stroke-opacity"],
		["strokeWidth", "stroke-width"],
		["textAnchor", "text-anchor"],
		["textDecoration", "text-decoration"],
		["textRendering", "text-rendering"],
		["transformOrigin", "transform-origin"],
		["underlinePosition", "underline-position"],
		["underlineThickness", "underline-thickness"],
		["unicodeBidi", "unicode-bidi"],
		["unicodeRange", "unicode-range"],
		["unitsPerEm", "units-per-em"],
		["vAlphabetic", "v-alphabetic"],
		["vHanging", "v-hanging"],
		["vIdeographic", "v-ideographic"],
		["vMathematical", "v-mathematical"],
		["vectorEffect", "vector-effect"],
		["vertAdvY", "vert-adv-y"],
		["vertOriginX", "vert-origin-x"],
		["vertOriginY", "vert-origin-y"],
		["wordSpacing", "word-spacing"],
		["writingMode", "writing-mode"],
		["xmlnsXlink", "xmlns:xlink"],
		["xHeight", "x-height"]
	]), hn = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function gn(e) {
		return hn.test("" + e) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : e;
	}
	function _n() {}
	var vn = null;
	function yn(e) {
		return e = e.target || e.srcElement || window, e.correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e;
	}
	var bn = null, xn = null;
	function Sn(e) {
		var t = Mt(e);
		if (t && (e = t.stateNode)) {
			var n = e[St] || null;
			switch (e = t.stateNode, t.type) {
				case "input":
					if (nn(e, n.value, n.defaultValue, n.defaultValue, n.checked, n.defaultChecked, n.type, n.name), t = n.name, n.type === "radio" && t != null) {
						for (n = e; n.parentNode;) n = n.parentNode;
						for (n = n.querySelectorAll("input[name=\"" + tn("" + t) + "\"][type=\"radio\"]"), t = 0; t < n.length; t++) {
							var r = n[t];
							if (r !== e && r.form === e.form) {
								var a = r[St] || null;
								if (!a) throw Error(i(90));
								nn(r, a.value, a.defaultValue, a.defaultValue, a.checked, a.defaultChecked, a.type, a.name);
							}
						}
						for (t = 0; t < n.length; t++) r = n[t], r.form === e.form && $t(r);
					}
					break;
				case "textarea":
					sn(e, n.value, n.defaultValue);
					break;
				case "select": t = n.value, t != null && on(e, !!n.multiple, t, !1);
			}
		}
	}
	var Cn = !1;
	function wn(e, t, n) {
		if (Cn) return e(t, n);
		Cn = !0;
		try {
			return e(t);
		} finally {
			if (Cn = !1, (bn !== null || xn !== null) && (zd(), bn && (t = bn, e = xn, xn = bn = null, Sn(t), e))) for (t = 0; t < e.length; t++) Sn(e[t]);
		}
	}
	function Tn(e, t) {
		var n = e.stateNode;
		if (n === null) return null;
		var r = n[St] || null;
		if (r === null) return null;
		switch (n = r[t], t) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(r = !r.disabled) || (e = e.type, r = e !== "button" && e !== "input" && e !== "select" && e !== "textarea"), e = !r;
				break;
			default: e = !1;
		}
		if (e) return null;
		if (n && typeof n != "function") throw Error(i(231, t, typeof n));
		return n;
	}
	var En = typeof window < "u" && window.document !== void 0 && window.document.createElement !== void 0, Dn = !1;
	if (En) try {
		var On = {};
		Object.defineProperty(On, "passive", { get: function() {
			Dn = !0;
		} }), window.addEventListener("test", On, On), window.removeEventListener("test", On, On);
	} catch {
		Dn = !1;
	}
	var kn = null, An = null, jn = null;
	function Mn() {
		if (jn) return jn;
		var e, t = An, n = t.length, r, i = "value" in kn ? kn.value : kn.textContent, a = i.length;
		for (e = 0; e < n && t[e] === i[e]; e++);
		var o = n - e;
		for (r = 1; r <= o && t[n - r] === i[a - r]; r++);
		return jn = i.slice(e, 1 < r ? 1 - r : void 0);
	}
	function Nn(e) {
		var t = e.keyCode;
		return "charCode" in e ? (e = e.charCode, e === 0 && t === 13 && (e = 13)) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0;
	}
	function Pn() {
		return !0;
	}
	function Fn() {
		return !1;
	}
	function In(e) {
		function t(t, n, r, i, a) {
			for (var o in this._reactName = t, this._targetInst = r, this.type = n, this.nativeEvent = i, this.target = a, this.currentTarget = null, e) e.hasOwnProperty(o) && (t = e[o], this[o] = t ? t(i) : i[o]);
			return this.isDefaultPrevented = (i.defaultPrevented == null ? !1 === i.returnValue : i.defaultPrevented) ? Pn : Fn, this.isPropagationStopped = Fn, this;
		}
		return D(t.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var e = this.nativeEvent;
				e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != "unknown" && (e.returnValue = !1), this.isDefaultPrevented = Pn);
			},
			stopPropagation: function() {
				var e = this.nativeEvent;
				e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != "unknown" && (e.cancelBubble = !0), this.isPropagationStopped = Pn);
			},
			persist: function() {},
			isPersistent: Pn
		}), t;
	}
	var Ln = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(e) {
			return e.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	}, Rn = In(Ln), zn = D({}, Ln, {
		view: 0,
		detail: 0
	}), Bn = In(zn), Vn, Hn, Un, Wn = D({}, zn, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: tr,
		button: 0,
		buttons: 0,
		relatedTarget: function(e) {
			return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget;
		},
		movementX: function(e) {
			return "movementX" in e ? e.movementX : (e !== Un && (Un && e.type === "mousemove" ? (Vn = e.screenX - Un.screenX, Hn = e.screenY - Un.screenY) : Hn = Vn = 0, Un = e), Vn);
		},
		movementY: function(e) {
			return "movementY" in e ? e.movementY : Hn;
		}
	}), Gn = In(Wn), Kn = In(D({}, Wn, { dataTransfer: 0 })), qn = In(D({}, zn, { relatedTarget: 0 })), Jn = In(D({}, Ln, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), Yn = In(D({}, Ln, { clipboardData: function(e) {
		return "clipboardData" in e ? e.clipboardData : window.clipboardData;
	} })), Xn = In(D({}, Ln, { data: 0 })), Zn = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	}, Qn = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	}, $n = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function er(e) {
		var t = this.nativeEvent;
		return t.getModifierState ? t.getModifierState(e) : (e = $n[e]) ? !!t[e] : !1;
	}
	function tr() {
		return er;
	}
	var nr = In(D({}, zn, {
		key: function(e) {
			if (e.key) {
				var t = Zn[e.key] || e.key;
				if (t !== "Unidentified") return t;
			}
			return e.type === "keypress" ? (e = Nn(e), e === 13 ? "Enter" : String.fromCharCode(e)) : e.type === "keydown" || e.type === "keyup" ? Qn[e.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: tr,
		charCode: function(e) {
			return e.type === "keypress" ? Nn(e) : 0;
		},
		keyCode: function(e) {
			return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		},
		which: function(e) {
			return e.type === "keypress" ? Nn(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		}
	})), rr = In(D({}, Wn, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	})), ir = In(D({}, Ln, { submitter: 0 })), ar = In(D({}, zn, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: tr
	})), or = In(D({}, Ln, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), sr = In(D({}, Wn, {
		deltaX: function(e) {
			return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
		},
		deltaY: function(e) {
			return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	})), cr = In(D({}, Ln, {
		newState: 0,
		oldState: 0,
		source: 0
	})), lr = [
		9,
		13,
		27,
		32
	], ur = En && "CompositionEvent" in window, dr = null;
	En && "documentMode" in document && (dr = document.documentMode);
	var fr = En && "TextEvent" in window && !dr, pr = En && (!ur || dr && 8 < dr && 11 >= dr), mr = " ", hr = !1;
	function gr(e, t) {
		switch (e) {
			case "keyup": return lr.indexOf(t.keyCode) !== -1;
			case "keydown": return t.keyCode !== 229;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function _r(e) {
		return e = e.detail, typeof e == "object" && "data" in e ? e.data : null;
	}
	var vr = !1;
	function yr(e, t) {
		switch (e) {
			case "compositionend": return _r(t);
			case "keypress": return t.which === 32 ? (hr = !0, mr) : null;
			case "textInput": return e = t.data, e === mr && hr ? null : e;
			default: return null;
		}
	}
	function br(e, t) {
		if (vr) return e === "compositionend" || !ur && gr(e, t) ? (e = Mn(), jn = An = kn = null, vr = !1, e) : null;
		switch (e) {
			case "paste": return null;
			case "keypress":
				if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
					if (t.char && 1 < t.char.length) return t.char;
					if (t.which) return String.fromCharCode(t.which);
				}
				return null;
			case "compositionend": return pr && t.locale !== "ko" ? null : t.data;
			default: return null;
		}
	}
	var xr = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function Sr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t === "input" ? !!xr[e.type] : t === "textarea";
	}
	function Cr(e, t, n, r) {
		bn ? xn ? xn.push(r) : xn = [r] : bn = r, t = Jf(t, "onChange"), 0 < t.length && (n = new Rn("onChange", "change", null, n, r), e.push({
			event: n,
			listeners: t
		}));
	}
	var wr = null, Tr = null;
	function Er(e) {
		Vf(e, 0);
	}
	function Dr(e) {
		if ($t(Nt(e))) return e;
	}
	function Or(e, t) {
		if (e === "change") return t;
	}
	var kr = !1;
	if (En) {
		var Ar;
		if (En) {
			var jr = "oninput" in document;
			if (!jr) {
				var Mr = document.createElement("div");
				Mr.setAttribute("oninput", "return;"), jr = typeof Mr.oninput == "function";
			}
			Ar = jr;
		} else Ar = !1;
		kr = Ar && (!document.documentMode || 9 < document.documentMode);
	}
	function Nr() {
		wr && (wr.detachEvent("onpropertychange", Pr), Tr = wr = null);
	}
	function Pr(e) {
		if (e.propertyName === "value" && Dr(Tr)) {
			var t = [];
			Cr(t, Tr, e, yn(e)), wn(Er, t);
		}
	}
	function Fr(e, t, n) {
		e === "focusin" ? (Nr(), wr = t, Tr = n, wr.attachEvent("onpropertychange", Pr)) : e === "focusout" && Nr();
	}
	function Ir(e) {
		if (e === "selectionchange" || e === "keyup" || e === "keydown") return Dr(Tr);
	}
	function Lr(e, t) {
		if (e === "click") return Dr(t);
	}
	function Rr(e, t) {
		if (e === "input" || e === "change") return Dr(t);
	}
	function zr(e, t) {
		return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t;
	}
	var Br = typeof Object.is == "function" ? Object.is : zr;
	function Vr(e, t) {
		if (Br(e, t)) return !0;
		if (typeof e != "object" || !e || typeof t != "object" || !t) return !1;
		var n = Object.keys(e), r = Object.keys(t);
		if (n.length !== r.length) return !1;
		for (r = 0; r < n.length; r++) {
			var i = n[r];
			if (!Pe.call(t, i) || !Br(e[i], t[i])) return !1;
		}
		return !0;
	}
	function Hr(e) {
		if (e ||= typeof document < "u" ? document : void 0, e === void 0) return null;
		try {
			return e.activeElement || e.body;
		} catch {
			return e.body;
		}
	}
	function Ur(e) {
		for (; e && e.firstChild;) e = e.firstChild;
		return e;
	}
	function Wr(e, t) {
		var n = Ur(e);
		e = 0;
		for (var r; n;) {
			if (n.nodeType === 3) {
				if (r = e + n.textContent.length, e <= t && r >= t) return {
					node: n,
					offset: t - e
				};
				e = r;
			}
			e: {
				for (; n;) {
					if (n.nextSibling) {
						n = n.nextSibling;
						break e;
					}
					n = n.parentNode;
				}
				n = void 0;
			}
			n = Ur(n);
		}
	}
	function Gr(e, t) {
		return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? Gr(e, t.parentNode) : "contains" in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1;
	}
	function Kr(e) {
		e = e != null && e.ownerDocument != null && e.ownerDocument.defaultView != null ? e.ownerDocument.defaultView : window;
		for (var t = Hr(e.document); t instanceof e.HTMLIFrameElement;) {
			try {
				var n = typeof t.contentWindow.location.href == "string";
			} catch {
				n = !1;
			}
			if (n) e = t.contentWindow;
			else break;
			t = Hr(e.document);
		}
		return t;
	}
	function qr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true");
	}
	var Jr = En && "documentMode" in document && 11 >= document.documentMode, Yr = null, Xr = null, Zr = null, Qr = !1;
	function $r(e, t, n) {
		var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
		Qr || Yr == null || Yr !== Hr(r) || (r = Yr, "selectionStart" in r && qr(r) ? r = {
			start: r.selectionStart,
			end: r.selectionEnd
		} : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = {
			anchorNode: r.anchorNode,
			anchorOffset: r.anchorOffset,
			focusNode: r.focusNode,
			focusOffset: r.focusOffset
		}), Zr && Vr(Zr, r) || (Zr = r, r = Jf(Xr, "onSelect"), 0 < r.length && (t = new Rn("onSelect", "select", null, t, n), e.push({
			event: t,
			listeners: r
		}), t.target = Yr)));
	}
	function ei(e, t) {
		var n = {};
		return n[e.toLowerCase()] = t.toLowerCase(), n["Webkit" + e] = "webkit" + t, n["Moz" + e] = "moz" + t, n;
	}
	var ti = {
		animationend: ei("Animation", "AnimationEnd"),
		animationiteration: ei("Animation", "AnimationIteration"),
		animationstart: ei("Animation", "AnimationStart"),
		transitionrun: ei("Transition", "TransitionRun"),
		transitionstart: ei("Transition", "TransitionStart"),
		transitioncancel: ei("Transition", "TransitionCancel"),
		transitionend: ei("Transition", "TransitionEnd")
	}, ni = {}, ri = {};
	En && (ri = document.createElement("div").style, "AnimationEvent" in window || (delete ti.animationend.animation, delete ti.animationiteration.animation, delete ti.animationstart.animation), "TransitionEvent" in window || delete ti.transitionend.transition);
	function ii(e) {
		if (ni[e]) return ni[e];
		if (!ti[e]) return e;
		var t = ti[e], n;
		for (n in t) if (t.hasOwnProperty(n) && n in ri) return ni[e] = t[n];
		return e;
	}
	var ai = ii("animationend"), oi = ii("animationiteration"), si = ii("animationstart"), ci = ii("transitionrun"), li = ii("transitionstart"), ui = ii("transitioncancel"), di = ii("transitionend"), fi = /* @__PURE__ */ new Map(), pi = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	pi.push("scrollEnd");
	function mi(e, t) {
		fi.set(e, t), zt(t, [e]);
	}
	var hi = 0;
	function gi(e, t) {
		if (e.name != null && e.name !== "auto") return e.name;
		if (t.autoName !== null) return t.autoName;
		e = bd.identifierPrefix;
		var n = hi++;
		return e = "_" + e + "t_" + n.toString(32) + "_", t.autoName = e;
	}
	function _i(e) {
		if (e == null || typeof e == "string") return e;
		var t = null, n = Od;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var i = e[n[r]];
			if (i != null) {
				if (i === "none") return "none";
				t = t == null ? i : t + (" " + i);
			}
		}
		return t ?? e.default;
	}
	function vi(e, t) {
		return e = _i(e), t = _i(t), t == null ? e === "auto" ? null : e : t === "auto" ? null : t;
	}
	var yi = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	}, bi = [], xi = 0, Si = 0;
	function Ci() {
		for (var e = xi, t = Si = xi = 0; t < e;) {
			var n = bi[t];
			bi[t++] = null;
			var r = bi[t];
			bi[t++] = null;
			var i = bi[t];
			bi[t++] = null;
			var a = bi[t];
			if (bi[t++] = null, r !== null && i !== null) {
				var o = r.pending;
				o === null ? i.next = i : (i.next = o.next, o.next = i), r.pending = i;
			}
			a !== 0 && Di(n, i, a);
		}
	}
	function wi(e, t, n, r) {
		bi[xi++] = e, bi[xi++] = t, bi[xi++] = n, bi[xi++] = r, Si |= r, e.lanes |= r, e = e.alternate, e !== null && (e.lanes |= r);
	}
	function Ti(e, t, n, r) {
		return wi(e, t, n, r), Oi(e);
	}
	function Ei(e, t) {
		return wi(e, null, null, t), Oi(e);
	}
	function Di(e, t, n) {
		e.lanes |= n;
		var r = e.alternate;
		r !== null && (r.lanes |= n);
		for (var i = !1, a = e.return; a !== null;) a.childLanes |= n, r = a.alternate, r !== null && (r.childLanes |= n), a.tag === 22 && (e = a.stateNode, e === null || e._visibility & 1 || (i = !0)), e = a, a = a.return;
		return e.tag === 3 ? (a = e.stateNode, i && t !== null && (i = 31 - Ze(n), e = a.hiddenUpdates, r = e[i], r === null ? e[i] = [t] : r.push(t), t.lane = n | 536870912), a) : null;
	}
	function Oi(e) {
		if (50 < kd) throw kd = 0, Ad = null, Error(i(185));
		for (var t = e.return; t !== null;) e = t, t = e.return;
		return e.tag === 3 ? e.stateNode : null;
	}
	var ki = {};
	function Ai(e, t, n, r) {
		this.tag = e, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.refCleanup = this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
	}
	function ji(e, t, n, r) {
		return new Ai(e, t, n, r);
	}
	function Mi(e) {
		return e = e.prototype, !(!e || !e.isReactComponent);
	}
	function Ni(e, t) {
		var n = e.alternate;
		return n === null ? (n = ji(e.tag, t, e.key, e.mode), n.elementType = e.elementType, n.type = e.type, n.stateNode = e.stateNode, n.alternate = e, e.alternate = n) : (n.pendingProps = t, n.type = e.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e.flags & 0x47f00000, n.childLanes = e.childLanes, n.lanes = e.lanes, n.child = e.child, n.memoizedProps = e.memoizedProps, n.memoizedState = e.memoizedState, n.updateQueue = e.updateQueue, t = e.dependencies, n.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}, n.sibling = e.sibling, n.index = e.index, n.ref = e.ref, n.refCleanup = e.refCleanup, n;
	}
	function Pi(e, t) {
		e.flags &= 0x47f00002;
		var n = e.alternate;
		return n === null ? (e.childLanes = 0, e.lanes = t, e.child = null, e.subtreeFlags = 0, e.memoizedProps = null, e.memoizedState = null, e.updateQueue = null, e.dependencies = null, e.stateNode = null) : (e.childLanes = n.childLanes, e.lanes = n.lanes, e.child = n.child, e.subtreeFlags = 0, e.deletions = null, e.memoizedProps = n.memoizedProps, e.memoizedState = n.memoizedState, e.updateQueue = n.updateQueue, e.type = n.type, t = n.dependencies, e.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}), e;
	}
	function Fi(e, t, n, r, a, o) {
		var s = 0;
		if (r = e, typeof r == "function") Mi(r) && (s = 1);
		else if (typeof r == "string") s = qm(e, n, be.current) ? 26 : e === "html" || e === "head" || e === "body" ? 27 : 5;
		else e: switch (r) {
			case ae: return e = ji(31, n, t, a), e.elementType = ae, e.lanes = o, e;
			case j: return Ii(n.children, a, o, t);
			case ee:
				s = 8, a |= 24;
				break;
			case M: return e = ji(12, n, t, a | 2), e.elementType = M, e.lanes = o, e;
			case te: return e = ji(13, n, t, a), e.elementType = te, e.lanes = o, e;
			case ne: return e = ji(19, n, t, a), e.elementType = ne, e.lanes = o, e;
			case oe:
			case ce: return e = a | 32, e = ji(30, n, t, e), e.elementType = ce, e.lanes = o, e.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}, e;
			default:
				if (typeof r == "object" && r) switch (r.$$typeof) {
					case P:
						s = 10;
						break e;
					case N:
						s = 9;
						break e;
					case F:
						s = 11;
						break e;
					case re:
						s = 14;
						break e;
					case ie:
						s = 16, r = null;
						break e;
				}
				s = 29, n = Error(i(130, e === null ? "null" : typeof e, "")), r = null;
		}
		return t = ji(s, n, t, a), t.elementType = e, t.type = r, t.lanes = o, t;
	}
	function Ii(e, t, n, r) {
		return e = ji(7, e, r, t), e.lanes = n, e;
	}
	function Li(e, t, n) {
		return e = ji(6, e, null, t), e.lanes = n, e;
	}
	function Ri(e) {
		var t = ji(18, null, null, 0);
		return t.stateNode = e, t;
	}
	function zi(e, t, n) {
		return t = ji(4, e.children === null ? [] : e.children, e.key, t), t.lanes = n, t.stateNode = {
			containerInfo: e.containerInfo,
			pendingChildren: null,
			implementation: e.implementation
		}, t;
	}
	var Bi = /* @__PURE__ */ new WeakMap();
	function Vi(e, t) {
		if (typeof e == "object" && e) {
			var n = Bi.get(e);
			return n === void 0 ? (t = {
				value: e,
				source: t,
				stack: Ne(t)
			}, Bi.set(e, t), t) : n;
		}
		return {
			value: e,
			source: t,
			stack: Ne(t)
		};
	}
	var Hi = [], Ui = 0, Wi = null, Gi = 0, Ki = [], qi = 0, Ji = null, Yi = 1, Xi = "";
	function Zi(e, t) {
		Hi[Ui++] = Gi, Hi[Ui++] = Wi, Wi = e, Gi = t;
	}
	function Qi(e, t, n) {
		Ki[qi++] = Yi, Ki[qi++] = Xi, Ki[qi++] = Ji, Ji = e;
		var r = Yi;
		e = Xi;
		var i = 32 - Ze(r) - 1;
		r &= ~(1 << i), n += 1;
		var a = 32 - Ze(t) + i;
		if (30 < a) {
			var o = i - i % 5;
			a = (r & (1 << o) - 1).toString(32), r >>= o, i -= o, Yi = 1 << 32 - Ze(t) + i | n << i | r, Xi = a + e;
		} else Yi = 1 << a | n << i | r, Xi = e;
	}
	function $i(e) {
		e.return !== null && (Zi(e, 1), Qi(e, 1, 0));
	}
	function ea(e) {
		for (; e === Wi;) Wi = Hi[--Ui], Hi[Ui] = null, Gi = Hi[--Ui], Hi[Ui] = null;
		for (; e === Ji;) Ji = Ki[--qi], Ki[qi] = null, Xi = Ki[--qi], Ki[qi] = null, Yi = Ki[--qi], Ki[qi] = null;
	}
	function ta(e, t) {
		Ki[qi++] = Yi, Ki[qi++] = Xi, Ki[qi++] = Ji, Yi = t.id, Xi = t.overflow, Ji = e;
	}
	var na = null, V = null, H = !1, ra = null, ia = !1, aa = Error(i(519));
	function oa(e) {
		throw fa(Vi(Error(i(418, 1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML", "")), e)), aa;
	}
	function sa(e) {
		var t = e.stateNode, n = e.type, r = e.memoizedProps;
		switch (t[xt] = e, t[St] = r, n) {
			case "dialog":
				Q("cancel", t), Q("close", t);
				break;
			case "iframe":
			case "object":
			case "embed":
				Q("load", t);
				break;
			case "video":
			case "audio":
				for (n = 0; n < zf.length; n++) Q(zf[n], t);
				break;
			case "source":
				Q("error", t);
				break;
			case "img":
			case "image":
			case "link":
				Q("error", t), Q("load", t);
				break;
			case "details":
				Q("toggle", t);
				break;
			case "input":
				Q("invalid", t), rn(t, r.value, r.defaultValue, r.checked, r.defaultChecked, r.type, r.name, !0);
				break;
			case "select":
				Q("invalid", t);
				break;
			case "textarea": Q("invalid", t), cn(t, r.value, r.defaultValue, r.children);
		}
		n = r.children, typeof n != "string" && typeof n != "number" && typeof n != "bigint" || t.textContent === "" + n || !0 === r.suppressHydrationWarning || ep(t.textContent, n) ? (r.popover != null && (Q("beforetoggle", t), Q("toggle", t)), r.onScroll != null && Q("scroll", t), r.onScrollEnd != null && Q("scrollend", t), r.onClick != null && (t.onclick = _n), t = !0) : t = !1, t || oa(e, !0);
	}
	function ca(e) {
		for (na = e.return; na;) switch (na.tag) {
			case 5:
			case 31:
			case 13:
				ia = !1;
				return;
			case 27:
			case 3:
				ia = !0;
				return;
			default: na = na.return;
		}
	}
	function la(e) {
		if (e !== na) return !1;
		if (!H) return ca(e), H = !0, !1;
		var t = e.tag, n;
		if ((n = t !== 3 && t !== 27) && ((n = t === 5) && (n = e.type, n = n === "form" || n === "button" || pp(e.type, e.memoizedProps)), n = !n), n && V && oa(e), ca(e), t === 13) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			V = dm(e);
		} else if (t === 31) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			V = dm(e);
		} else t === 27 ? (t = V, Sp(e.type) ? (e = um, um = null, V = e) : V = t) : V = na ? lm(e.stateNode.nextSibling) : null;
		return !0;
	}
	function ua() {
		V = na = null, H = !1;
	}
	function da() {
		var e = ra;
		return e !== null && (fd === null ? fd = e : fd.push.apply(fd, e), ra = null), e;
	}
	function fa(e) {
		ra === null ? ra = [e] : ra.push(e);
	}
	var pa = ve(null), ma = null, ha = null;
	function ga(e, t, n) {
		R(pa, t._currentValue), t._currentValue = n;
	}
	function _a(e) {
		e._currentValue = pa.current, ye(pa);
	}
	function va(e, t, n) {
		for (; e !== null;) {
			var r = e.alternate;
			if ((e.childLanes & t) === t ? r !== null && (r.childLanes & t) !== t && (r.childLanes |= t) : (e.childLanes |= t, r !== null && (r.childLanes |= t)), e === n) break;
			e = e.return;
		}
	}
	function ya(e, t, n, r) {
		var a = e.child;
		for (a !== null && (a.return = e); a !== null;) {
			var o = a.dependencies;
			if (o !== null) {
				var s = a.child;
				o = o.firstContext;
				e: for (; o !== null;) {
					var c = o;
					o = a;
					for (var l = 0; l < t.length; l++) if (c.context === t[l]) {
						o.lanes |= n, c = o.alternate, c !== null && (c.lanes |= n), va(o.return, n, e), r || (s = null);
						break e;
					}
					o = c.next;
				}
			} else if (a.tag === 18) {
				if (s = a.return, s === null) throw Error(i(341));
				s.lanes |= n, o = s.alternate, o !== null && (o.lanes |= n), va(s, n, e), s = null;
			} else a.tag === 13 && a.memoizedState !== null && a.memoizedState.dehydrated === null ? (a.lanes |= n, s = a.alternate, s !== null && (s.lanes |= n), va(a.return, n, e), s = a.child, s = s === null ? null : s.sibling) : s = a.child;
			if (s !== null) s.return = a;
			else for (s = a; s !== null;) {
				if (s === e) {
					s = null;
					break;
				}
				if (a = s.sibling, a !== null) {
					a.return = s.return, s = a;
					break;
				}
				s = s.return;
			}
			a = s;
		}
	}
	function ba(e, t, n, r) {
		e = null;
		for (var a = t, o = !1; a !== null;) {
			if (!o) {
				if (a.flags & 524288) o = !0;
				else if (a.flags & 262144) break;
			}
			if (a.tag === 10) {
				var s = a.alternate;
				if (s === null) throw Error(i(387));
				if (s = s.memoizedProps, s !== null) {
					var c = a.type;
					Br(a.pendingProps.value, s.value) || (e === null ? e = [c] : e.push(c));
				}
			} else if (a === Ce.current) {
				if (s = a.alternate, s === null) throw Error(i(387));
				s.memoizedState.memoizedState !== a.memoizedState.memoizedState && (e === null ? e = [sh] : e.push(sh));
			}
			a = a.return;
		}
		return e !== null && ya(t, e, n, r), t.flags |= 262144, e !== null;
	}
	function xa(e) {
		for (e = e.firstContext; e !== null;) {
			if (!Br(e.context._currentValue, e.memoizedValue)) return !0;
			e = e.next;
		}
		return !1;
	}
	function Sa(e) {
		ma = e, ha = null, e = e.dependencies, e !== null && (e.firstContext = null);
	}
	function Ca(e) {
		return Ta(ma, e);
	}
	function wa(e, t) {
		return ma === null && Sa(e), Ta(e, t);
	}
	function Ta(e, t) {
		var n = t._currentValue;
		if (t = {
			context: t,
			memoizedValue: n,
			next: null
		}, ha === null) {
			if (e === null) throw Error(i(308));
			ha = t, e.dependencies = {
				lanes: 0,
				firstContext: t
			}, e.flags |= 524288;
		} else ha = ha.next = t;
		return n;
	}
	var Ea = typeof AbortController < "u" ? AbortController : function() {
		var e = [], t = this.signal = {
			aborted: !1,
			addEventListener: function(t, n) {
				e.push(n);
			}
		};
		this.abort = function() {
			t.aborted = !0, e.forEach(function(e) {
				return e();
			});
		};
	}, Da = t.unstable_scheduleCallback, Oa = t.unstable_NormalPriority, ka = {
		$$typeof: P,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function Aa() {
		return {
			controller: new Ea(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function ja(e) {
		e.refCount--, e.refCount === 0 && Da(Oa, function() {
			e.controller.abort();
		});
	}
	function Ma(e, t) {
		if (e.pendingLanes & 4194048) {
			var n = e.transitionTypes;
			for (n === null && (n = e.transitionTypes = []), e = 0; e < t.length; e++) {
				var r = t[e];
				n.indexOf(r) === -1 && n.push(r);
			}
		}
	}
	var Na = null;
	function Pa(e) {
		var t = e.transitionTypes;
		return e.transitionTypes = null, t;
	}
	var Fa = null, Ia = 0, La = 0, Ra = null;
	function za(e, t) {
		if (Fa === null) {
			var n = Fa = [];
			Ia = 0, La = Pf(), Ra = {
				status: "pending",
				value: void 0,
				then: function(e) {
					n.push(e);
				}
			};
		}
		return Ia++, t.then(Ba, Ba), t;
	}
	function Ba() {
		if (--Ia === 0 && (Na = null, Fa !== null)) {
			Ra !== null && (Ra.status = "fulfilled");
			var e = Fa;
			Fa = null, La = 0, Ra = null;
			for (var t = 0; t < e.length; t++) (0, e[t])();
		}
	}
	function Va(e, t) {
		var n = [], r = {
			status: "pending",
			value: null,
			reason: null,
			then: function(e) {
				n.push(e);
			}
		};
		return e.then(function() {
			r.status = "fulfilled", r.value = t;
			for (var e = 0; e < n.length; e++) (0, n[e])(t);
		}, function(e) {
			for (r.status = "rejected", r.reason = e, e = 0; e < n.length; e++) (0, n[e])(void 0);
		}), r;
	}
	var Ha = I.S;
	I.S = function(e, t) {
		if (hd = ze(), typeof t == "object" && t && typeof t.then == "function" && za(e, t), Na !== null) for (var n = bf; n !== null;) Ma(n, Na), n = n.next;
		if (n = e.types, n !== null) {
			for (var r = bf; r !== null;) Ma(r, n), r = r.next;
			if (La !== 0) {
				r = Na, r === null && (r = Na = []);
				for (var i = 0; i < n.length; i++) {
					var a = n[i];
					r.indexOf(a) === -1 && r.push(a);
				}
			}
		}
		Ha !== null && Ha(e, t);
	};
	var Ua = ve(null);
	function Wa() {
		var e = Ua.current;
		return e === null ? q.pooledCache : e;
	}
	function Ga(e, t) {
		t === null ? R(Ua, Ua.current) : R(Ua, t.pool);
	}
	function Ka() {
		var e = Wa();
		return e === null ? null : {
			parent: ka._currentValue,
			pool: e
		};
	}
	var qa = Error(i(460)), Ja = Error(i(474)), Ya = Error(i(542)), Xa = { then: function() {} };
	function Za(e) {
		return e = e.status, e === "fulfilled" || e === "rejected";
	}
	function Qa(e, t, n) {
		switch (n = e[n], n === void 0 ? e.push(t) : n !== t && (t.then(_n, _n), t = n), t.status) {
			case "fulfilled": return t.value;
			case "rejected": throw e = t.reason, no(e), e === void 0 && !("reason" in t) ? Error(i(600)) : e;
			default:
				if (typeof t.status == "string") t.then(_n, _n);
				else {
					if (e = q, e !== null && 100 < e.shellSuspendCounter) throw Error(i(482));
					e = t, e.status = "pending", e.then(function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "fulfilled", n.value = e;
						}
					}, function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "rejected", n.reason = e;
						}
					});
				}
				switch (t.status) {
					case "fulfilled": return t.value;
					case "rejected": throw e = t.reason, no(e), e;
				}
				throw eo = t, qa;
		}
	}
	function $a(e) {
		try {
			return (0, e._init)(e._payload);
		} catch (e) {
			throw typeof e == "object" && e && typeof e.then == "function" ? (eo = e, qa) : e;
		}
	}
	var eo = null;
	function to() {
		if (eo === null) throw Error(i(459));
		var e = eo;
		return eo = null, e;
	}
	function no(e) {
		if (e === qa || e === Ya) throw Error(i(483));
	}
	var ro = null, io = 0;
	function ao(e) {
		var t = io;
		return io += 1, ro === null && (ro = []), Qa(ro, e, t);
	}
	function oo(e, t) {
		t = t.props.ref, e.ref = t === void 0 ? null : t;
	}
	function so(e, t) {
		throw t.$$typeof === O ? Error(i(525)) : (e = Object.prototype.toString.call(t), Error(i(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e)));
	}
	function co(e) {
		function t(t, n) {
			if (e) {
				var r = t.deletions;
				r === null ? (t.deletions = [n], t.flags |= 16) : r.push(n);
			}
		}
		function n(n, r) {
			if (!e) return null;
			for (; r !== null;) t(n, r), r = r.sibling;
			return null;
		}
		function r(e) {
			for (var t = /* @__PURE__ */ new Map(); e !== null;) e.key === null ? t.set(e.index, e) : t.set(e.key, e), e = e.sibling;
			return t;
		}
		function a(e, t) {
			return e = Ni(e, t), e.index = 0, e.sibling = null, e;
		}
		function o(t, n, r) {
			return t.index = r, e ? (r = t.alternate, r === null ? (t.flags |= 0x8000002, n) : (r = r.index, r < n ? (t.flags |= 2, n) : r)) : (t.flags |= 1048576, n);
		}
		function s(t) {
			return e && t.alternate === null && (t.flags |= 0x8000002), t;
		}
		function c(e, t, n, r) {
			return t === null || t.tag !== 6 ? (t = Li(n, e.mode, r), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function l(e, t, n, r) {
			var i = n.type;
			return i === j ? (e = d(e, t, n.props.children, r, n.key), oo(e, n), e) : t !== null && (t.elementType === i || typeof i == "object" && i && i.$$typeof === ie && $a(i) === t.type) ? (t = a(t, n.props), oo(t, n), t.return = e, t) : (t = Fi(n.type, n.key, n.props, null, e.mode, r), oo(t, n), t.return = e, t);
		}
		function u(e, t, n, r) {
			return t === null || t.tag !== 4 || t.stateNode.containerInfo !== n.containerInfo || t.stateNode.implementation !== n.implementation ? (t = zi(n, e.mode, r), t.return = e, t) : (t = a(t, n.children || []), t.return = e, t);
		}
		function d(e, t, n, r, i) {
			return t === null || t.tag !== 7 ? (t = Ii(n, e.mode, r, i), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function f(e, t, n) {
			if (typeof t == "string" && t !== "" || typeof t == "number" || typeof t == "bigint") return t = Li("" + t, e.mode, n), t.return = e, t;
			if (typeof t == "object" && t) {
				switch (t.$$typeof) {
					case k: return n = Fi(t.type, t.key, t.props, null, e.mode, n), oo(n, t), n.return = e, n;
					case A: return t = zi(t, e.mode, n), t.return = e, t;
					case ie: return t = $a(t), f(e, t, n);
				}
				if (me(t) || de(t)) return t = Ii(t, e.mode, n, null), t.return = e, t;
				if (typeof t.then == "function") return f(e, ao(t), n);
				if (t.$$typeof === P) return f(e, wa(e, t), n);
				so(e, t);
			}
			return null;
		}
		function p(e, t, n, r) {
			var i = t === null ? null : t.key;
			if (typeof n == "string" && n !== "" || typeof n == "number" || typeof n == "bigint") return i === null ? c(e, t, "" + n, r) : null;
			if (typeof n == "object" && n) {
				switch (n.$$typeof) {
					case k: return n.key === i ? l(e, t, n, r) : null;
					case A: return n.key === i ? u(e, t, n, r) : null;
					case ie: return n = $a(n), p(e, t, n, r);
				}
				if (me(n) || de(n)) return i === null ? d(e, t, n, r, null) : null;
				if (typeof n.then == "function") return p(e, t, ao(n), r);
				if (n.$$typeof === P) return p(e, t, wa(e, n), r);
				so(e, n);
			}
			return null;
		}
		function m(e, t, n, r, i) {
			if (typeof r == "string" && r !== "" || typeof r == "number" || typeof r == "bigint") return e = e.get(n) || null, c(t, e, "" + r, i);
			if (typeof r == "object" && r) {
				switch (r.$$typeof) {
					case k: return e = e.get(r.key === null ? n : r.key) || null, l(t, e, r, i);
					case A: return e = e.get(r.key === null ? n : r.key) || null, u(t, e, r, i);
					case ie: return r = $a(r), m(e, t, n, r, i);
				}
				if (me(r) || de(r)) return e = e.get(n) || null, d(t, e, r, i, null);
				if (typeof r.then == "function") return m(e, t, n, ao(r), i);
				if (r.$$typeof === P) return m(e, t, n, wa(t, r), i);
				so(t, r);
			}
			return null;
		}
		function h(i, a, s, c) {
			for (var l = null, u = null, d = a, h = a = 0, g = null; d !== null && h < s.length; h++) {
				d.index > h ? (g = d, d = null) : g = d.sibling;
				var _ = p(i, d, s[h], c);
				if (_ === null) {
					d === null && (d = g);
					break;
				}
				e && d && _.alternate === null && t(i, d), a = o(_, a, h), u === null ? l = _ : u.sibling = _, u = _, d = g;
			}
			if (h === s.length) return n(i, d), H && Zi(i, h), l;
			if (d === null) {
				for (; h < s.length; h++) d = f(i, s[h], c), d !== null && (a = o(d, a, h), u === null ? l = d : u.sibling = d, u = d);
				return H && Zi(i, h), l;
			}
			for (d = r(d); h < s.length; h++) g = m(d, i, h, s[h], c), g !== null && (e && (_ = g.alternate, _ !== null && d.delete(_.key === null ? h : _.key)), a = o(g, a, h), u === null ? l = g : u.sibling = g, u = g);
			return e && d.forEach(function(e) {
				return t(i, e);
			}), H && Zi(i, h), l;
		}
		function g(a, s, c, l) {
			if (c == null) throw Error(i(151));
			for (var u = null, d = null, h = s, g = s = 0, _ = null, v = c.next(); h !== null && !v.done; g++, v = c.next()) {
				h.index > g ? (_ = h, h = null) : _ = h.sibling;
				var y = p(a, h, v.value, l);
				if (y === null) {
					h === null && (h = _);
					break;
				}
				e && h && y.alternate === null && t(a, h), s = o(y, s, g), d === null ? u = y : d.sibling = y, d = y, h = _;
			}
			if (v.done) return n(a, h), H && Zi(a, g), u;
			if (h === null) {
				for (; !v.done; g++, v = c.next()) v = f(a, v.value, l), v !== null && (s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
				return H && Zi(a, g), u;
			}
			for (h = r(h); !v.done; g++, v = c.next()) v = m(h, a, g, v.value, l), v !== null && (e && (_ = v.alternate, _ !== null && h.delete(_.key === null ? g : _.key)), s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
			return e && h.forEach(function(e) {
				return t(a, e);
			}), H && Zi(a, g), u;
		}
		function _(e, r, o, c) {
			if (typeof o == "object" && o && o.type === j && o.key === null && o.props.ref === void 0 && (o = o.props.children), typeof o == "object" && o) {
				switch (o.$$typeof) {
					case k:
						e: {
							for (var l = o.key; r !== null;) {
								if (r.key === l) {
									if (l = o.type, l === j) {
										if (r.tag === 7) {
											n(e, r.sibling), c = a(r, o.props.children), oo(c, o), c.return = e, e = c;
											break e;
										}
									} else if (r.elementType === l || typeof l == "object" && l && l.$$typeof === ie && $a(l) === r.type) {
										n(e, r.sibling), c = a(r, o.props), oo(c, o), c.return = e, e = c;
										break e;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							o.type === j ? (c = Ii(o.props.children, e.mode, c, o.key), oo(c, o), c.return = e, e = c) : (c = Fi(o.type, o.key, o.props, null, e.mode, c), oo(c, o), c.return = e, e = c);
						}
						return s(e);
					case A:
						e: {
							for (l = o.key; r !== null;) {
								if (r.key === l) {
									if (r.tag === 4 && r.stateNode.containerInfo === o.containerInfo && r.stateNode.implementation === o.implementation) {
										n(e, r.sibling), c = a(r, o.children || []), c.return = e, e = c;
										break e;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							c = zi(o, e.mode, c), c.return = e, e = c;
						}
						return s(e);
					case ie: return o = $a(o), _(e, r, o, c);
				}
				if (me(o)) return h(e, r, o, c);
				if (de(o)) {
					if (l = de(o), typeof l != "function") throw Error(i(150));
					return o = l.call(o), g(e, r, o, c);
				}
				if (typeof o.then == "function") return _(e, r, ao(o), c);
				if (o.$$typeof === P) return _(e, r, wa(e, o), c);
				so(e, o);
			}
			return typeof o == "string" && o !== "" || typeof o == "number" || typeof o == "bigint" ? (o = "" + o, r !== null && r.tag === 6 ? (n(e, r.sibling), c = a(r, o), c.return = e, e = c) : (n(e, r), c = Li(o, e.mode, c), c.return = e, e = c), s(e)) : n(e, r);
		}
		return function(e, t, n, r) {
			try {
				io = 0;
				var i = _(e, t, n, r);
				return ro = null, i;
			} catch (t) {
				if (t === qa || t === Ya) throw t;
				var a = ji(29, t, null, e.mode);
				return a.lanes = r, a.return = e, a;
			}
		};
	}
	var lo = co(!0), uo = co(!1), fo = !1;
	function po(e) {
		e.updateQueue = {
			baseState: e.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				lanes: 0,
				hiddenCallbacks: null
			},
			callbacks: null
		};
	}
	function mo(e, t) {
		e = e.updateQueue, t.updateQueue === e && (t.updateQueue = {
			baseState: e.baseState,
			firstBaseUpdate: e.firstBaseUpdate,
			lastBaseUpdate: e.lastBaseUpdate,
			shared: e.shared,
			callbacks: null
		});
	}
	function ho(e) {
		return {
			lane: e,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function go(e, t, n) {
		var r = e.updateQueue;
		if (r === null) return null;
		if (r = r.shared, K & 2) {
			var i = r.pending;
			return i === null ? t.next = t : (t.next = i.next, i.next = t), r.pending = t, t = Oi(e), Di(e, null, n), t;
		}
		return wi(e, r, t, n), Oi(e);
	}
	function _o(e, t, n) {
		if (t = t.updateQueue, t !== null && (t = t.shared, n & 4194048)) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, mt(e, n);
		}
	}
	function vo(e, t) {
		var n = e.updateQueue, r = e.alternate;
		if (r !== null && (r = r.updateQueue, n === r)) {
			var i = null, a = null;
			if (n = n.firstBaseUpdate, n !== null) {
				do {
					var o = {
						lane: n.lane,
						tag: n.tag,
						payload: n.payload,
						callback: null,
						next: null
					};
					a === null ? i = a = o : a = a.next = o, n = n.next;
				} while (n !== null);
				a === null ? i = a = t : a = a.next = t;
			} else i = a = t;
			n = {
				baseState: r.baseState,
				firstBaseUpdate: i,
				lastBaseUpdate: a,
				shared: r.shared,
				callbacks: r.callbacks
			}, e.updateQueue = n;
		} else e = n.lastBaseUpdate, e === null ? n.firstBaseUpdate = t : e.next = t, n.lastBaseUpdate = t;
	}
	var yo = !1;
	function bo() {
		if (yo) {
			var e = Ra;
			if (e !== null) throw e;
		}
	}
	function xo(e, t, n, r) {
		yo = !1;
		var i = e.updateQueue;
		fo = !1;
		var a = i.firstBaseUpdate, o = i.lastBaseUpdate, s = i.shared.pending;
		if (s !== null) {
			i.shared.pending = null;
			var c = s, l = c.next;
			c.next = null, o === null ? a = l : o.next = l, o = c;
			var u = e.alternate;
			u !== null && (u = u.updateQueue, s = u.lastBaseUpdate, s !== o && (s === null ? u.firstBaseUpdate = l : s.next = l, u.lastBaseUpdate = c));
		}
		if (a !== null) {
			var d = i.baseState;
			o = 0, u = l = c = null, s = a;
			do {
				var f = s.lane & -536870913, p = f !== s.lane;
				if (p ? (Y & f) === f : (r & f) === f) {
					f !== 0 && f === La && (yo = !0), u !== null && (u = u.next = {
						lane: 0,
						tag: s.tag,
						payload: s.payload,
						callback: null,
						next: null
					});
					e: {
						var m = e, h = s;
						f = t;
						var g = n;
						switch (h.tag) {
							case 1:
								if (m = h.payload, typeof m == "function") {
									d = m.call(g, d, f);
									break e;
								}
								d = m;
								break e;
							case 3: m.flags = m.flags & -65537 | 128;
							case 0:
								if (m = h.payload, f = typeof m == "function" ? m.call(g, d, f) : m, f == null) break e;
								d = D({}, d, f);
								break e;
							case 2: fo = !0;
						}
					}
					f = s.callback, f !== null && (e.flags |= 64, p && (e.flags |= 8192), p = i.callbacks, p === null ? i.callbacks = [f] : p.push(f));
				} else p = {
					lane: f,
					tag: s.tag,
					payload: s.payload,
					callback: s.callback,
					next: null
				}, u === null ? (l = u = p, c = d) : u = u.next = p, o |= f;
				if (s = s.next, s === null) {
					if (s = i.shared.pending, s === null) break;
					p = s, s = p.next, p.next = null, i.lastBaseUpdate = p, i.shared.pending = null;
				}
			} while (1);
			u === null && (c = d), i.baseState = c, i.firstBaseUpdate = l, i.lastBaseUpdate = u, a === null && (i.shared.lanes = 0), od |= o, e.lanes = o, e.memoizedState = d;
		}
	}
	function So(e, t) {
		if (typeof e != "function") throw Error(i(191, e));
		e.call(t);
	}
	function Co(e, t) {
		var n = e.callbacks;
		if (n !== null) for (e.callbacks = null, e = 0; e < n.length; e++) So(n[e], t);
	}
	var wo = ve(null), To = ve(0);
	function Eo(e, t) {
		e = id, R(To, e), R(wo, t), id = e | t.baseLanes;
	}
	function Do() {
		R(To, id), R(wo, wo.current);
	}
	function Oo() {
		id = To.current, ye(wo), ye(To);
	}
	var ko = ve(null), Ao = null;
	function jo(e) {
		var t = e.alternate;
		R(Io, Io.current & 1), R(ko, e), Ao === null && (t === null || wo.current !== null || t.memoizedState !== null) && (Ao = e);
	}
	function Mo(e) {
		R(Io, Io.current), R(ko, e), Ao === null && (Ao = e);
	}
	function No(e) {
		e.tag === 22 ? (R(Io, Io.current), R(ko, e), Ao === null && (Ao = e)) : Po();
	}
	function Po() {
		R(Io, Io.current), R(ko, ko.current);
	}
	function Fo(e) {
		ye(ko), Ao === e && (Ao = null), ye(Io);
	}
	var Io = ve(0);
	function Lo(e, t) {
		R(ko, ko.current), R(Io, t);
	}
	function Ro(e) {
		ye(Io), ye(ko), Ao === e && (Ao = null);
	}
	function zo(e) {
		for (var t = e; t !== null;) {
			if (t.tag === 13) {
				var n = t.memoizedState;
				if (n !== null && (n = n.dehydrated, n === null || om(n) || sm(n))) return t;
			} else if (t.tag === 19 && t.memoizedProps.revealOrder !== "independent") {
				if (t.flags & 128) return t;
			} else if (t.child !== null) {
				t.child.return = t, t = t.child;
				continue;
			}
			if (t === e) break;
			for (; t.sibling === null;) {
				if (t.return === null || t.return === e) return null;
				t = t.return;
			}
			t.sibling.return = t.return, t = t.sibling;
		}
		return null;
	}
	var Bo = 0, U = null, W = null, Vo = null, Ho = !1, Uo = !1, Wo = !1, Go = 0, Ko = 0, qo = null, Jo = 0;
	function Yo() {
		throw Error(i(321));
	}
	function Xo(e, t) {
		if (t === null) return !1;
		for (var n = 0; n < t.length && n < e.length; n++) if (!Br(e[n], t[n])) return !1;
		return !0;
	}
	function Zo(e, t, n, r, i, a) {
		return Bo = a, U = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, I.H = e === null || e.memoizedState === null ? mc : hc, Wo = !1, a = n(r, i), Wo = !1, Uo && (a = $o(t, n, r, i)), Qo(e), a;
	}
	function Qo(e) {
		I.H = pc;
		var t = W !== null && W.next !== null;
		if (Bo = 0, Vo = W = U = null, Ho = !1, Ko = 0, qo = null, t) throw Error(i(300));
		e === null || Mc || (e = e.dependencies, e !== null && xa(e) && (Mc = !0));
	}
	function $o(e, t, n, r) {
		U = e;
		var a = 0;
		do {
			if (Uo && (qo = null), Ko = 0, Uo = !1, 25 <= a) throw Error(i(301));
			if (a += 1, Vo = W = null, e.updateQueue != null) {
				var o = e.updateQueue;
				o.lastEffect = null, o.events = null, o.stores = null, o.memoCache != null && (o.memoCache.index = 0);
			}
			I.H = gc, o = t(n, r);
		} while (Uo);
		return o;
	}
	function es() {
		var e = I.H, t = e.useState()[0];
		return t = typeof t.then == "function" ? ss(t) : t, e = e.useState()[0], (W === null ? null : W.memoizedState) !== e && (U.flags |= 1024), t;
	}
	function ts() {
		var e = Go !== 0;
		return Go = 0, e;
	}
	function ns(e, t, n) {
		t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~n;
	}
	function rs(e) {
		if (Ho) {
			for (e = e.memoizedState; e !== null;) {
				var t = e.queue;
				t !== null && (t.pending = null), e = e.next;
			}
			Ho = !1;
		}
		Bo = 0, Vo = W = U = null, Uo = !1, Ko = Go = 0, qo = null;
	}
	function is() {
		var e = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		return Vo === null ? U.memoizedState = Vo = e : Vo = Vo.next = e, Vo;
	}
	function as() {
		if (W === null) {
			var e = U.alternate;
			e = e === null ? null : e.memoizedState;
		} else e = W.next;
		var t = Vo === null ? U.memoizedState : Vo.next;
		if (t !== null) Vo = t, W = e;
		else {
			if (e === null) throw U.alternate === null ? Error(i(467)) : Error(i(310));
			W = e, e = {
				memoizedState: W.memoizedState,
				baseState: W.baseState,
				baseQueue: W.baseQueue,
				queue: W.queue,
				next: null
			}, Vo === null ? U.memoizedState = Vo = e : Vo = Vo.next = e;
		}
		return Vo;
	}
	function os() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function ss(e) {
		var t = Ko;
		return Ko += 1, qo === null && (qo = []), e = Qa(qo, e, t), t = U, (Vo === null ? t.memoizedState : Vo.next) === null && (t = t.alternate, I.H = t === null || t.memoizedState === null ? mc : hc), e;
	}
	function cs(e) {
		if (typeof e == "object" && e) {
			if (typeof e.then == "function") return ss(e);
			if (e.$$typeof === le) return;
			if (e.$$typeof === P) return Ca(e);
		}
		throw Error(i(438, String(e)));
	}
	function ls(e) {
		var t = null, n = U.updateQueue;
		if (n !== null && (t = n.memoCache), t == null) {
			var r = U.alternate;
			r !== null && (r = r.updateQueue, r !== null && (r = r.memoCache, r != null && (t = {
				data: r.data.map(function(e) {
					return e.slice();
				}),
				index: 0
			})));
		}
		if (t ??= {
			data: [],
			index: 0
		}, n === null && (n = os(), U.updateQueue = n), n.memoCache = t, n = t.data[t.index], n === void 0) for (n = t.data[t.index] = Array(e), r = 0; r < e; r++) n[r] = se;
		return t.index++, n;
	}
	function us(e, t) {
		return typeof t == "function" ? t(e) : t;
	}
	function ds(e) {
		return fs(as(), W, e);
	}
	function fs(e, t, n) {
		var r = e.queue;
		if (r === null) throw Error(i(311));
		r.lastRenderedReducer = n;
		var a = e.baseQueue, o = r.pending;
		if (o !== null) {
			if (a !== null) {
				var s = a.next;
				a.next = o.next, o.next = s;
			}
			t.baseQueue = a = o, r.pending = null;
		}
		if (o = e.baseState, a === null) e.memoizedState = o;
		else {
			t = a.next;
			var c = s = null, l = null, u = t, d = !1;
			do {
				var f = u.lane & -536870913;
				if (f === u.lane ? (Bo & f) === f : (Y & f) === f) {
					var p = u.revertLane;
					if (p === 0) l !== null && (l = l.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}), f === La && (d = !0);
					else if ((Bo & p) === p) {
						u = u.next, p === La && (d = !0);
						continue;
					} else f = {
						lane: 0,
						revertLane: u.revertLane,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}, l === null ? (c = l = f, s = o) : l = l.next = f, U.lanes |= p, od |= p;
					f = u.action, Wo && n(o, f), o = u.hasEagerState ? u.eagerState : n(o, f);
				} else p = {
					lane: f,
					revertLane: u.revertLane,
					gesture: u.gesture,
					action: u.action,
					hasEagerState: u.hasEagerState,
					eagerState: u.eagerState,
					next: null
				}, l === null ? (c = l = p, s = o) : l = l.next = p, U.lanes |= f, od |= f;
				u = u.next;
			} while (u !== null && u !== t);
			if (l === null ? s = o : l.next = c, !Br(o, e.memoizedState) && (Mc = !0, d && (n = Ra, n !== null))) throw n;
			e.memoizedState = o, e.baseState = s, e.baseQueue = l, r.lastRenderedState = o;
		}
		return a === null && (r.lanes = 0), [e.memoizedState, r.dispatch];
	}
	function ps(e) {
		var t = as(), n = t.queue;
		if (n === null) throw Error(i(311));
		n.lastRenderedReducer = e;
		var r = n.dispatch, a = n.pending, o = t.memoizedState;
		if (a !== null) {
			n.pending = null;
			var s = a = a.next;
			do
				o = e(o, s.action), s = s.next;
			while (s !== a);
			Br(o, t.memoizedState) || (Mc = !0), t.memoizedState = o, t.baseQueue === null && (t.baseState = o), n.lastRenderedState = o;
		}
		return [o, r];
	}
	function ms(e, t, n) {
		var r = U, a = as(), o = H;
		if (o) {
			if (n === void 0) throw Error(i(407));
			n = n();
		} else n = t();
		var s = !Br((W || a).memoizedState, n);
		if (s && (a.memoizedState = n, Mc = !0), a = a.queue, zs(_s.bind(null, r, a, e), [e]), e = a.getSnapshot !== t || s || Vo !== null && !!(Vo.memoizedState.tag & 1), Ps(e ? 9 : 8, { destroy: void 0 }, gs.bind(null, r, a, n, t), null), e) {
			if (r.flags |= 2048, q === null) throw Error(i(349));
			o || Bo & 127 || hs(r, t, n);
		}
		return n;
	}
	function hs(e, t, n) {
		e.flags |= 16384, e = {
			getSnapshot: t,
			value: n
		}, t = U.updateQueue, t === null ? (t = os(), U.updateQueue = t, t.stores = [e]) : (n = t.stores, n === null ? t.stores = [e] : n.push(e));
	}
	function gs(e, t, n, r) {
		t.value = n, t.getSnapshot = r, vs(t) && ys(e);
	}
	function _s(e, t, n) {
		return n(function() {
			vs(t) && ys(e);
		});
	}
	function vs(e) {
		var t = e.getSnapshot;
		e = e.value;
		try {
			var n = t();
			return !Br(e, n);
		} catch {
			return !0;
		}
	}
	function ys(e) {
		var t = Ei(e, 2);
		t !== null && Pd(t, e, 2);
	}
	function bs(e) {
		var t = is();
		if (typeof e == "function") {
			var n = e;
			if (e = n(), Wo) {
				Xe(!0);
				try {
					n();
				} finally {
					Xe(!1);
				}
			}
		}
		return t.memoizedState = t.baseState = e, t.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: us,
			lastRenderedState: e
		}, t;
	}
	function xs(e, t, n, r) {
		return e.baseState = n, fs(e, W, typeof r == "function" ? r : us);
	}
	function Ss(e, t, n, r, a) {
		if (uc(e)) throw Error(i(485));
		if (e = t.action, e !== null) {
			var o = {
				payload: a,
				action: e,
				next: null,
				isTransition: !0,
				status: "pending",
				value: null,
				reason: null,
				listeners: [],
				then: function(e) {
					o.listeners.push(e);
				}
			};
			I.T === null ? o.isTransition = !1 : n(!0), r(o), n = t.pending, n === null ? (o.next = t.pending = o, Cs(t, o)) : (o.next = n.next, t.pending = n.next = o);
		}
	}
	function Cs(e, t) {
		var n = t.action, r = t.payload, i = e.state;
		if (t.isTransition) {
			var a = I.T, o = {};
			o.types = a === null ? null : a.types, I.T = o;
			try {
				var s = n(i, r), c = I.S;
				c !== null && c(o, s), ws(e, t, s);
			} catch (n) {
				Es(e, t, n);
			} finally {
				a !== null && o.types !== null && (a.types = o.types), I.T = a;
			}
		} else try {
			a = n(i, r), ws(e, t, a);
		} catch (n) {
			Es(e, t, n);
		}
	}
	function ws(e, t, n) {
		typeof n == "object" && n && typeof n.then == "function" ? n.then(function(n) {
			Ts(e, t, n);
		}, function(n) {
			return Es(e, t, n);
		}) : Ts(e, t, n);
	}
	function Ts(e, t, n) {
		t.status = "fulfilled", t.value = n, Ds(t), e.state = n, t = e.pending, t !== null && (n = t.next, n === t ? e.pending = null : (n = n.next, t.next = n, Cs(e, n)));
	}
	function Es(e, t, n) {
		var r = e.pending;
		if (e.pending = null, r !== null) {
			r = r.next;
			do
				t.status = "rejected", t.reason = n, Ds(t), t = t.next;
			while (t !== r);
		}
		e.action = null;
	}
	function Ds(e) {
		e = e.listeners;
		for (var t = 0; t < e.length; t++) (0, e[t])();
	}
	function Os(e, t) {
		return t;
	}
	function ks(e, t) {
		if (H) {
			var n = q.formState;
			if (n !== null) {
				e: {
					var r = U;
					if (H) {
						if (V) {
							t: {
								for (var i = V, a = ia; i.nodeType !== 8;) if (!a || (i = lm(i.nextSibling), i === null)) {
									i = null;
									break t;
								}
								a = i.data, i = a === "F!" || a === "F" ? i : null;
							}
							if (i) {
								V = lm(i.nextSibling), r = i.data === "F!";
								break e;
							}
						}
						oa(r);
					}
					r = !1;
				}
				r && (t = n[0]);
			}
		}
		return n = is(), n.memoizedState = n.baseState = t, r = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: Os,
			lastRenderedState: t
		}, n.queue = r, n = sc.bind(null, U, r), r.dispatch = n, r = bs(!1), a = lc.bind(null, U, !1, r.queue), r = is(), i = {
			state: t,
			dispatch: null,
			action: e,
			pending: null
		}, r.queue = i, n = Ss.bind(null, U, i, a, n), i.dispatch = n, r.memoizedState = e, [
			t,
			n,
			!1
		];
	}
	function As(e) {
		return js(as(), W, e);
	}
	function js(e, t, n) {
		if (t = fs(e, t, Os)[0], e = ds(us)[0], typeof t == "object" && t && typeof t.then == "function") try {
			var r = ss(t);
		} catch (e) {
			throw e === qa ? Ya : e;
		}
		else r = t;
		t = as();
		var i = t.queue, a = i.dispatch;
		return n !== t.memoizedState && (U.flags |= 2048, Ps(9, { destroy: void 0 }, Ms.bind(null, i, n), null)), [
			r,
			a,
			e
		];
	}
	function Ms(e, t) {
		e.action = t;
	}
	function Ns(e) {
		var t = as(), n = W;
		if (n !== null) return js(t, n, e);
		as(), t = t.memoizedState, n = as();
		var r = n.queue.dispatch;
		return n.memoizedState = e, [
			t,
			r,
			!1
		];
	}
	function Ps(e, t, n, r) {
		return e = {
			tag: e,
			create: n,
			deps: r,
			inst: t,
			next: null
		}, t = U.updateQueue, t === null && (t = os(), U.updateQueue = t), n = t.lastEffect, n === null ? t.lastEffect = e.next = e : (r = n.next, n.next = e, e.next = r, t.lastEffect = e), e;
	}
	function Fs() {
		return as().memoizedState;
	}
	function Is(e, t, n, r) {
		var i = is();
		U.flags |= e, i.memoizedState = Ps(1 | t, { destroy: void 0 }, n, r === void 0 ? null : r);
	}
	function Ls(e, t, n, r) {
		var i = as();
		r = r === void 0 ? null : r;
		var a = i.memoizedState.inst;
		W !== null && r !== null && Xo(r, W.memoizedState.deps) ? i.memoizedState = Ps(t, a, n, r) : (U.flags |= e, i.memoizedState = Ps(1 | t, a, n, r));
	}
	function Rs(e, t) {
		Is(8390656, 8, e, t);
	}
	function zs(e, t) {
		Ls(2048, 8, e, t);
	}
	function Bs(e) {
		U.flags |= 4;
		var t = U.updateQueue;
		if (t === null) t = os(), U.updateQueue = t, t.events = [e];
		else {
			var n = t.events;
			n === null ? t.events = [e] : n.push(e);
		}
	}
	function Vs(e) {
		var t = as().memoizedState;
		return Bs({
			ref: t,
			nextImpl: e
		}), function() {
			if (K & 2) throw Error(i(440));
			return t.impl.apply(void 0, arguments);
		};
	}
	function Hs(e, t) {
		return Ls(4, 2, e, t);
	}
	function Us(e, t) {
		return Ls(4, 4, e, t);
	}
	function Ws(e, t) {
		if (typeof t == "function") {
			e = e();
			var n = t(e);
			return function() {
				typeof n == "function" ? n() : t(null);
			};
		}
		if (t != null) return e = e(), t.current = e, function() {
			t.current = null;
		};
	}
	function Gs(e, t, n) {
		n = n == null ? null : n.concat([e]), Ls(4, 4, Ws.bind(null, t, e), n);
	}
	function Ks() {}
	function qs(e, t) {
		var n = as();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		return t !== null && Xo(t, r[1]) ? r[0] : (n.memoizedState = [e, t], e);
	}
	function Js(e, t) {
		var n = as();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		if (t !== null && Xo(t, r[1])) return r[0];
		if (r = e(), Wo) {
			Xe(!0);
			try {
				e();
			} finally {
				Xe(!1);
			}
		}
		return n.memoizedState = [r, t], r;
	}
	function Ys(e, t, n) {
		return n === void 0 || Bo & 0x40000000 && !(Y & 261930) ? e.memoizedState = t : (e.memoizedState = n, e = Md(), U.lanes |= e, od |= e, n);
	}
	function Xs(e, t, n, r) {
		return Br(n, t) ? n : wo.current === null ? !(Bo & 106) || Bo & 0x40000000 && !(Y & 261930) ? (Mc = !0, e.memoizedState = n) : (e = Md(), U.lanes |= e, od |= e, t) : (e = Ys(e, n, r), Br(e, t) || (Mc = !0), e);
	}
	function Zs(e, t, n, r, i) {
		var a = L.p;
		L.p = a !== 0 && 8 > a ? a : 8;
		var o = I.T, s = {};
		s.types = o === null ? null : o.types, I.T = s, lc(e, !1, t, n);
		try {
			var c = i(), l = I.S;
			l !== null && l(s, c), typeof c == "object" && c && typeof c.then == "function" ? cc(e, t, Va(c, r), jd(e)) : cc(e, t, r, jd(e));
		} catch (n) {
			cc(e, t, {
				then: function() {},
				status: "rejected",
				reason: n
			}, jd());
		} finally {
			L.p = a, o !== null && s.types !== null && (o.types = s.types), I.T = o;
		}
	}
	function Qs() {}
	function $s(e, t, n, r) {
		if (e.tag !== 5) throw Error(i(476));
		Zs(e, ec(e).queue, t, he, n === null ? Qs : function() {
			return tc(e), n(r);
		});
	}
	function ec(e) {
		var t = e.memoizedState;
		if (t !== null) return t;
		t = {
			memoizedState: he,
			baseState: he,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: us,
				lastRenderedState: he
			},
			next: null
		};
		var n = {};
		return t.next = {
			memoizedState: n,
			baseState: n,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: us,
				lastRenderedState: n
			},
			next: null
		}, e.memoizedState = t, e = e.alternate, e !== null && (e.memoizedState = t), t;
	}
	function tc(e) {
		var t = ec(e);
		t.next === null && (t = e.alternate.memoizedState), cc(e, t.next.queue, {}, jd());
	}
	function nc() {
		return Ca(sh);
	}
	function rc() {
		return as().memoizedState;
	}
	function ic() {
		return as().memoizedState;
	}
	function ac(e) {
		for (var t = e.return; t !== null;) {
			switch (t.tag) {
				case 24:
				case 3:
					var n = jd();
					e = ho(n);
					var r = go(t, e, n);
					r !== null && (Pd(r, t, n), _o(r, t, n)), t = { cache: Aa() }, e.payload = t;
					return;
			}
			t = t.return;
		}
	}
	function oc(e, t, n) {
		var r = jd();
		n = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, uc(e) ? dc(t, n) : (n = Ti(e, t, n, r), n !== null && (Pd(n, e, r), fc(n, t, r)));
	}
	function sc(e, t, n) {
		cc(e, t, n, jd());
	}
	function cc(e, t, n, r) {
		var i = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (uc(e)) dc(t, i);
		else {
			var a = e.alternate;
			if (e.lanes === 0 && (a === null || a.lanes === 0) && (a = t.lastRenderedReducer, a !== null)) try {
				var o = t.lastRenderedState, s = a(o, n);
				if (i.hasEagerState = !0, i.eagerState = s, Br(s, o)) return wi(e, t, i, 0), q === null && Ci(), !1;
			} catch {}
			if (n = Ti(e, t, i, r), n !== null) return Pd(n, e, r), fc(n, t, r), !0;
		}
		return !1;
	}
	function lc(e, t, n, r) {
		if (r = {
			lane: 2,
			revertLane: Pf(),
			gesture: null,
			action: r,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, uc(e)) {
			if (t) throw Error(i(479));
		} else t = Ti(e, n, r, 2), t !== null && Pd(t, e, 2);
	}
	function uc(e) {
		var t = e.alternate;
		return e === U || t !== null && t === U;
	}
	function dc(e, t) {
		Uo = Ho = !0;
		var n = e.pending;
		n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t;
	}
	function fc(e, t, n) {
		if (n & 4194048) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, mt(e, n);
		}
	}
	var pc = {
		readContext: Ca,
		use: cs,
		useCallback: Yo,
		useContext: Yo,
		useEffect: Yo,
		useImperativeHandle: Yo,
		useLayoutEffect: Yo,
		useInsertionEffect: Yo,
		useMemo: Yo,
		useReducer: Yo,
		useRef: Yo,
		useState: Yo,
		useDebugValue: Yo,
		useDeferredValue: Yo,
		useTransition: Yo,
		useSyncExternalStore: Yo,
		useId: Yo,
		useHostTransitionStatus: Yo,
		useFormState: Yo,
		useActionState: Yo,
		useOptimistic: Yo,
		useMemoCache: Yo,
		useCacheRefresh: Yo,
		useEffectEvent: Yo
	}, mc = {
		readContext: Ca,
		use: cs,
		useCallback: function(e, t) {
			return is().memoizedState = [e, t === void 0 ? null : t], e;
		},
		useContext: Ca,
		useEffect: Rs,
		useImperativeHandle: function(e, t, n) {
			n = n == null ? null : n.concat([e]), Is(4194308, 4, Ws.bind(null, t, e), n);
		},
		useLayoutEffect: function(e, t) {
			return Is(4194308, 4, e, t);
		},
		useInsertionEffect: function(e, t) {
			Is(4, 2, e, t);
		},
		useMemo: function(e, t) {
			var n = is();
			t = t === void 0 ? null : t;
			var r = e();
			if (Wo) {
				Xe(!0);
				try {
					e();
				} finally {
					Xe(!1);
				}
			}
			return n.memoizedState = [r, t], r;
		},
		useReducer: function(e, t, n) {
			var r = is();
			if (n !== void 0) {
				var i = n(t);
				if (Wo) {
					Xe(!0);
					try {
						n(t);
					} finally {
						Xe(!1);
					}
				}
			} else i = t;
			return r.memoizedState = r.baseState = i, e = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: e,
				lastRenderedState: i
			}, r.queue = e, e = e.dispatch = oc.bind(null, U, e), [r.memoizedState, e];
		},
		useRef: function(e) {
			var t = is();
			return e = { current: e }, t.memoizedState = e;
		},
		useState: function(e) {
			e = bs(e);
			var t = e.queue, n = sc.bind(null, U, t);
			return t.dispatch = n, [e.memoizedState, n];
		},
		useDebugValue: Ks,
		useDeferredValue: function(e, t) {
			return Ys(is(), e, t);
		},
		useTransition: function() {
			var e = bs(!1);
			return e = Zs.bind(null, U, e.queue, !0, !1), is().memoizedState = e, [!1, e];
		},
		useSyncExternalStore: function(e, t, n) {
			var r = U, a = is();
			if (H) {
				if (n === void 0) throw Error(i(407));
				n = n();
			} else {
				if (n = t(), q === null) throw Error(i(349));
				Y & 127 || hs(r, t, n);
			}
			a.memoizedState = n;
			var o = {
				value: n,
				getSnapshot: t
			};
			return a.queue = o, Rs(_s.bind(null, r, o, e), [e]), r.flags |= 2048, Ps(9, { destroy: void 0 }, gs.bind(null, r, o, n, t), null), n;
		},
		useId: function() {
			var e = is(), t = q.identifierPrefix;
			if (H) {
				var n = Xi, r = Yi;
				n = (r & ~(1 << 32 - Ze(r) - 1)).toString(32) + n, t = "_" + t + "R_" + n, n = Go++, 0 < n && (t += "H" + n.toString(32)), t += "_";
			} else n = Jo++, t = "_" + t + "r_" + n.toString(32) + "_";
			return e.memoizedState = t;
		},
		useHostTransitionStatus: nc,
		useFormState: ks,
		useActionState: ks,
		useOptimistic: function(e) {
			var t = is();
			t.memoizedState = t.baseState = e;
			var n = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			return t.queue = n, t = lc.bind(null, U, !0, n), n.dispatch = t, [e, t];
		},
		useMemoCache: ls,
		useCacheRefresh: function() {
			return is().memoizedState = ac.bind(null, U);
		},
		useEffectEvent: function(e) {
			var t = is(), n = { impl: e };
			return t.memoizedState = n, function() {
				if (K & 2) throw Error(i(440));
				return n.impl.apply(void 0, arguments);
			};
		}
	}, hc = {
		readContext: Ca,
		use: cs,
		useCallback: qs,
		useContext: Ca,
		useEffect: zs,
		useImperativeHandle: Gs,
		useInsertionEffect: Hs,
		useLayoutEffect: Us,
		useMemo: Js,
		useReducer: ds,
		useRef: Fs,
		useState: function() {
			return ds(us);
		},
		useDebugValue: Ks,
		useDeferredValue: function(e, t) {
			return Xs(as(), W.memoizedState, e, t);
		},
		useTransition: function() {
			var e = ds(us)[0], t = as().memoizedState;
			return [typeof e == "boolean" ? e : ss(e), t];
		},
		useSyncExternalStore: ms,
		useId: rc,
		useHostTransitionStatus: nc,
		useFormState: As,
		useActionState: As,
		useOptimistic: function(e, t) {
			return xs(as(), W, e, t);
		},
		useMemoCache: ls,
		useCacheRefresh: ic,
		useEffectEvent: Vs
	}, gc = {
		readContext: Ca,
		use: cs,
		useCallback: qs,
		useContext: Ca,
		useEffect: zs,
		useImperativeHandle: Gs,
		useInsertionEffect: Hs,
		useLayoutEffect: Us,
		useMemo: Js,
		useReducer: ps,
		useRef: Fs,
		useState: function() {
			return ps(us);
		},
		useDebugValue: Ks,
		useDeferredValue: function(e, t) {
			var n = as();
			return W === null ? Ys(n, e, t) : Xs(n, W.memoizedState, e, t);
		},
		useTransition: function() {
			var e = ps(us)[0], t = as().memoizedState;
			return [typeof e == "boolean" ? e : ss(e), t];
		},
		useSyncExternalStore: ms,
		useId: rc,
		useHostTransitionStatus: nc,
		useFormState: Ns,
		useActionState: Ns,
		useOptimistic: function(e, t) {
			var n = as();
			return W === null ? (n.baseState = e, [e, n.queue.dispatch]) : xs(n, W, e, t);
		},
		useMemoCache: ls,
		useCacheRefresh: ic,
		useEffectEvent: Vs
	};
	function _c(e, t, n, r) {
		t = e.memoizedState, n = n(r, t), n = n == null ? t : D({}, t, n), e.memoizedState = n, e.lanes === 0 && (e.updateQueue.baseState = n);
	}
	var vc = {
		enqueueSetState: function(e, t, n) {
			e = e._reactInternals;
			var r = jd(), i = ho(r);
			i.payload = t, n != null && (i.callback = n), t = go(e, i, r), t !== null && (Pd(t, e, r), _o(t, e, r));
		},
		enqueueReplaceState: function(e, t, n) {
			e = e._reactInternals;
			var r = jd(), i = ho(r);
			i.tag = 1, i.payload = t, n != null && (i.callback = n), t = go(e, i, r), t !== null && (Pd(t, e, r), _o(t, e, r));
		},
		enqueueForceUpdate: function(e, t) {
			e = e._reactInternals;
			var n = jd(), r = ho(n);
			r.tag = 2, t != null && (r.callback = t), t = go(e, r, n), t !== null && (Pd(t, e, n), _o(t, e, n));
		}
	};
	function yc(e, t, n, r, i, a, o) {
		return e = e.stateNode, typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(r, a, o) : t.prototype && t.prototype.isPureReactComponent ? !Vr(n, r) || !Vr(i, a) : !0;
	}
	function bc(e, t, n, r) {
		e = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e && vc.enqueueReplaceState(t, t.state, null);
	}
	function xc(e, t) {
		var n = t;
		if ("ref" in t) for (var r in n = {}, t) r !== "ref" && (n[r] = t[r]);
		if (e = e.defaultProps) for (var i in n === t && (n = D({}, n)), e) n[i] === void 0 && (n[i] = e[i]);
		return n;
	}
	function Sc(e) {
		yi(e);
	}
	function Cc(e) {
		console.error(e);
	}
	function wc(e) {
		yi(e);
	}
	function Tc(e, t) {
		try {
			(0, e.onUncaughtError)(t.value, { componentStack: t.stack });
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function Ec(e, t, n) {
		try {
			(0, e.onCaughtError)(n.value, {
				componentStack: n.stack,
				errorBoundary: t.tag === 1 ? t.stateNode : null
			});
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function Dc(e, t, n) {
		return n = ho(n), n.tag = 3, n.payload = { element: null }, n.callback = function() {
			Tc(e, t);
		}, n;
	}
	function Oc(e) {
		return e = ho(e), e.tag = 3, e;
	}
	function kc(e, t, n, r) {
		var i = n.type.getDerivedStateFromError;
		if (typeof i == "function") {
			var a = r.value;
			e.payload = function() {
				return i(a);
			}, e.callback = function() {
				Ec(t, n, r);
			};
		}
		var o = n.stateNode;
		o !== null && typeof o.componentDidCatch == "function" && (e.callback = function() {
			Ec(t, n, r), typeof i != "function" && (vd === null ? vd = /* @__PURE__ */ new Set([this]) : vd.add(this));
			var e = r.stack;
			this.componentDidCatch(r.value, { componentStack: e === null ? "" : e });
		});
	}
	function Ac(e, t, n, r, a) {
		if (n.flags |= 32768, typeof r == "object" && r && typeof r.then == "function") {
			if (t = n.alternate, t !== null && ba(t, n, a, !0), n = ko.current, n !== null) {
				switch (n.tag) {
					case 31:
					case 13:
					case 19: return Ao === null ? Kd() : n.alternate === null && ad === 0 && (ad = 3), n.flags &= -257, n.flags |= 65536, n.lanes = a, r === Xa ? n.flags |= 16384 : (t = n.updateQueue, t === null ? n.updateQueue = /* @__PURE__ */ new Set([r]) : t.add(r), mf(e, r, a)), !1;
					case 22: return n.flags |= 65536, r === Xa ? n.flags |= 16384 : (t = n.updateQueue, t === null ? (t = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([r])
					}, n.updateQueue = t) : (n = t.retryQueue, n === null ? t.retryQueue = /* @__PURE__ */ new Set([r]) : n.add(r)), mf(e, r, a)), !1;
				}
				throw Error(i(435, n.tag));
			}
			return mf(e, r, a), Kd(), !1;
		}
		if (H) return t = ko.current, t === null ? (r !== aa && (t = Error(i(423), { cause: r }), fa(Vi(t, n))), e = e.current.alternate, e.flags |= 65536, a &= -a, e.lanes |= a, r = Vi(r, n), a = Dc(e.stateNode, r, a), vo(e, a), ad !== 4 && (ad = 2)) : (!(t.flags & 65536) && (t.flags |= 256), t.flags |= 65536, t.lanes = a, r !== aa && (e = Error(i(422), { cause: r }), fa(Vi(e, n)))), !1;
		var o = Error(i(520), { cause: r });
		if (o = Vi(o, n), dd === null ? dd = [o] : dd.push(o), ad !== 4 && (ad = 2), t === null) return !0;
		r = Vi(r, n), n = t;
		do {
			switch (n.tag) {
				case 3: return n.flags |= 65536, e = a & -a, n.lanes |= e, e = Dc(n.stateNode, r, e), vo(n, e), !1;
				case 1:
					if (t = n.type, o = n.stateNode, !(n.flags & 128) && (typeof t.getDerivedStateFromError == "function" || o !== null && typeof o.componentDidCatch == "function" && (vd === null || !vd.has(o)))) return n.flags |= 65536, a &= -a, n.lanes |= a, a = Oc(a), kc(a, e, n, r), vo(n, a), !1;
					break;
				case 22: if (n.memoizedState !== null) return n.flags |= 65536, !1;
			}
			n = n.return;
		} while (n !== null);
		return !1;
	}
	var jc = Error(i(461)), Mc = !1;
	function Nc(e, t, n, r) {
		t.child = e === null ? uo(t, null, n, r) : lo(t, e.child, n, r);
	}
	function Pc(e, t, n, r, i) {
		n = n.render;
		var a = t.ref;
		if ("ref" in r) {
			var o = {};
			for (var s in r) s !== "ref" && (o[s] = r[s]);
		} else o = r;
		return Sa(t), r = Zo(e, t, n, o, a, i), s = ts(), e !== null && !Mc ? (ns(e, t, i), cl(e, t, i)) : (H && s && $i(t), t.flags |= 1, Nc(e, t, r, i), t.child);
	}
	function Fc(e, t, n, r, i) {
		if (e === null) {
			var a = n.type;
			return typeof a == "function" && !Mi(a) && a.defaultProps === void 0 && n.compare === null ? (t.tag = 15, t.type = a, Ic(e, t, a, r, i)) : (e = Fi(n.type, null, r, t, t.mode, i), e.ref = t.ref, e.return = t, t.child = e);
		}
		if (a = e.child, !ll(e, i)) {
			var o = a.memoizedProps;
			if (n = n.compare, n = n === null ? Vr : n, n(o, r) && e.ref === t.ref) return cl(e, t, i);
		}
		return t.flags |= 1, e = Ni(a, r), e.ref = t.ref, e.return = t, t.child = e;
	}
	function Ic(e, t, n, r, i) {
		if (e !== null) {
			var a = e.memoizedProps;
			if (Vr(a, r) && e.ref === t.ref) {
				if (Mc = !1, t.pendingProps = r = a, ll(e, i)) e.flags & 131072 && (Mc = !0);
				else return t.lanes = e.lanes, cl(e, t, i);
			}
		}
		return Wc(e, t, n, r, i);
	}
	function Lc(e, t, n, r) {
		var i = r.children, a = e === null ? null : e.memoizedState;
		if (e === null && t.stateNode === null && (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), r.mode === "hidden") {
			if (t.flags & 128) {
				if (a = a === null ? n : a.baseLanes | n, e !== null) {
					for (r = t.child = e.child, i = 0; r !== null;) i = i | r.lanes | r.childLanes, r = r.sibling;
					r = i & ~a;
				} else r = 0, t.child = null;
				return zc(e, t, a, n, r);
			}
			if (n & 536870912) t.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, e !== null && Ga(t, a === null ? null : a.cachePool), a === null ? Do() : Eo(t, a), No(t);
			else return r = t.lanes = 536870912, zc(e, t, a === null ? n : a.baseLanes | n, n, r);
		} else a === null ? (e !== null && Ga(t, null), Do(), Po()) : (Ga(t, a.cachePool), Eo(t, a), Po(), t.memoizedState = null);
		return Nc(e, t, i, n), t.child;
	}
	function Rc(e, t) {
		return e !== null && e.tag === 22 || t.stateNode !== null || (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), t.sibling;
	}
	function zc(e, t, n, r, i) {
		var a = Wa();
		return a = a === null ? null : {
			parent: ka._currentValue,
			pool: a
		}, t.memoizedState = {
			baseLanes: n,
			cachePool: a
		}, e !== null && Ga(t, null), Do(), No(t), e !== null && ba(e, t, r, !0), t.childLanes = i, null;
	}
	function Bc(e, t) {
		return t = $c({
			mode: t.mode,
			children: t.children
		}, e.mode), t.ref = e.ref, e.child = t, t.return = e, t;
	}
	function Vc(e, t, n) {
		return lo(t, e.child, null, n), e = Bc(t, t.pendingProps), e.flags |= 2, Fo(t), t.memoizedState = null, e;
	}
	function Hc(e, t, n) {
		var r = t.pendingProps, a = !!(t.flags & 128);
		if (t.flags &= -129, e === null) {
			if (H) {
				if (r.mode === "hidden") return e = Bc(t, r), t.lanes = 536870912, e.memoizedState = {
					baseLanes: 0,
					cachePool: null
				}, Rc(null, e);
				if (Mo(t), (e = V) ? (e = am(e, ia), e = e !== null && e.data === "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Ji === null ? null : {
						id: Yi,
						overflow: Xi
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = Ri(e), n.return = t, t.child = n, na = t, V = null)) : e = null, e === null) throw oa(t);
				return t.lanes = 536870912, null;
			}
			return Bc(t, r);
		}
		var o = e.memoizedState;
		if (o !== null) {
			var s = o.dehydrated;
			if (Mo(t), a) {
				if (t.flags & 256) t.flags &= -257, t = Vc(e, t, n);
				else if (t.memoizedState !== null) t.child = e.child, t.flags |= 128, t = null;
				else throw Error(i(558));
			} else if (Mc || ba(e, t, n, !1), a = (n & e.childLanes) !== 0, Mc || a) {
				if (wo.current === null) {
					if (r = q, r !== null && (s = ht(r, n), s !== 0 && s !== o.retryLane)) throw o.retryLane = s, Ei(e, s), Pd(r, e, s), jc;
					Kd();
				}
				t = Vc(e, t, n);
			} else e = o.treeContext, V = lm(s.nextSibling), na = t, H = !0, ra = null, ia = !1, e !== null && ta(t, e), t = Bc(t, r), t.flags |= 0x8001000;
			return t;
		}
		return e = Ni(e.child, {
			mode: r.mode,
			children: r.children
		}), e.ref = t.ref, t.child = e, e.return = t, e;
	}
	function Uc(e, t) {
		var n = t.ref;
		if (n === null) e !== null && e.ref !== null && (t.flags |= 4194816);
		else {
			if (typeof n != "function" && typeof n != "object") throw Error(i(284));
			(e === null || e.ref !== n) && (t.flags |= 4194816);
		}
	}
	function Wc(e, t, n, r, i) {
		return Sa(t), n = Zo(e, t, n, r, void 0, i), r = ts(), e !== null && !Mc ? (ns(e, t, i), cl(e, t, i)) : (H && r && $i(t), t.flags |= 1, Nc(e, t, n, i), t.child);
	}
	function Gc(e, t, n, r, i, a) {
		return Sa(t), t.updateQueue = null, n = $o(t, r, n, i), Qo(e), r = ts(), e !== null && !Mc ? (ns(e, t, a), cl(e, t, a)) : (H && r && $i(t), t.flags |= 1, Nc(e, t, n, a), t.child);
	}
	function Kc(e, t, n, r, i) {
		if (Sa(t), t.stateNode === null) {
			var a = ki, o = n.contextType;
			typeof o == "object" && o && (a = Ca(o)), a = new n(r, a), t.memoizedState = a.state !== null && a.state !== void 0 ? a.state : null, a.updater = vc, t.stateNode = a, a._reactInternals = t, a = t.stateNode, a.props = r, a.state = t.memoizedState, a.refs = {}, po(t), o = n.contextType, a.context = typeof o == "object" && o ? Ca(o) : ki, a.state = t.memoizedState, o = n.getDerivedStateFromProps, typeof o == "function" && (_c(t, n, o, r), a.state = t.memoizedState), typeof n.getDerivedStateFromProps == "function" || typeof a.getSnapshotBeforeUpdate == "function" || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (o = a.state, typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount(), o !== a.state && vc.enqueueReplaceState(a, a.state, null), xo(t, r, a, i), bo(), a.state = t.memoizedState), typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !0;
		} else if (e === null) {
			a = t.stateNode;
			var s = t.memoizedProps, c = xc(n, s);
			a.props = c;
			var l = a.context, u = n.contextType;
			o = ki, typeof u == "object" && u && (o = Ca(u));
			var d = n.getDerivedStateFromProps;
			u = typeof d == "function" || typeof a.getSnapshotBeforeUpdate == "function", s = t.pendingProps !== s, u || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (s || l !== o) && bc(t, a, r, o), fo = !1;
			var f = t.memoizedState;
			a.state = f, xo(t, r, a, i), bo(), l = t.memoizedState, s || f !== l || fo ? (typeof d == "function" && (_c(t, n, d, r), l = t.memoizedState), (c = fo || yc(t, n, c, r, f, l, o)) ? (u || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount()), typeof a.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = l), a.props = r, a.state = l, a.context = o, r = c) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !1);
		} else {
			a = t.stateNode, mo(e, t), o = t.memoizedProps, u = xc(n, o), a.props = u, d = t.pendingProps, f = a.context, l = n.contextType, c = ki, typeof l == "object" && l && (c = Ca(l)), s = n.getDerivedStateFromProps, (l = typeof s == "function" || typeof a.getSnapshotBeforeUpdate == "function") || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (o !== d || f !== c) && bc(t, a, r, c), fo = !1, f = t.memoizedState, a.state = f, xo(t, r, a, i), bo();
			var p = t.memoizedState;
			o !== d || f !== p || fo || e !== null && e.dependencies !== null && xa(e.dependencies) ? (typeof s == "function" && (_c(t, n, s, r), p = t.memoizedState), (u = fo || yc(t, n, u, r, f, p, c) || e !== null && e.dependencies !== null && xa(e.dependencies)) ? (l || typeof a.UNSAFE_componentWillUpdate != "function" && typeof a.componentWillUpdate != "function" || (typeof a.componentWillUpdate == "function" && a.componentWillUpdate(r, p, c), typeof a.UNSAFE_componentWillUpdate == "function" && a.UNSAFE_componentWillUpdate(r, p, c)), typeof a.componentDidUpdate == "function" && (t.flags |= 4), typeof a.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = p), a.props = r, a.state = p, a.context = c, r = u) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), r = !1);
		}
		return a = r, Uc(e, t), r = !!(t.flags & 128), a || r ? (a = t.stateNode, n = r && typeof n.getDerivedStateFromError != "function" ? null : a.render(), t.flags |= 1, e !== null && r ? (t.child = lo(t, e.child, null, i), t.child = lo(t, null, n, i)) : Nc(e, t, n, i), t.memoizedState = a.state, e = t.child) : e = cl(e, t, i), e;
	}
	function qc(e, t, n, r) {
		return ua(), t.flags |= 256, Nc(e, t, n, r), t.child;
	}
	var Jc = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function Yc(e) {
		return {
			baseLanes: e,
			cachePool: Ka()
		};
	}
	function Xc(e, t, n) {
		return e = e === null ? 0 : e.childLanes & ~n, t && (e |= ld), e;
	}
	function Zc(e, t, n) {
		var r = t.pendingProps, i = !1, a = !!(t.flags & 128), o;
		if ((o = a) || (o = e !== null && e.memoizedState === null ? !1 : !!(Io.current & 2)), o && (i = !0, t.flags &= -129), o = !!(t.flags & 32), t.flags &= -33, e === null) {
			if (H) {
				if (i ? jo(t) : Po(), (e = V) ? (e = am(e, ia), e = e !== null && e.data !== "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Ji === null ? null : {
						id: Yi,
						overflow: Xi
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = Ri(e), n.return = t, t.child = n, na = t, V = null)) : e = null, e === null) throw oa(t);
				return t.lanes = sm(e) ? 32 : 536870912, null;
			}
			return a = r.children, r = r.fallback, i ? (Po(), i = t.mode, a = $c({
				mode: "hidden",
				children: a
			}, i), r = Ii(r, i, n, null), a.return = t, r.return = t, a.sibling = r, t.child = a, r = t.child, r.memoizedState = Yc(n), r.childLanes = Xc(e, o, n), t.memoizedState = Jc, Rc(null, r)) : (jo(t), Qc(t, a));
		}
		var s = e.memoizedState;
		if (s !== null) {
			var c = s.dehydrated;
			if (c !== null) return tl(e, t, a, o, r, c, s, n);
		}
		return i ? (Po(), i = r.fallback, a = t.mode, s = e.child, c = s.sibling, r = Ni(s, {
			mode: "hidden",
			children: r.children
		}), r.subtreeFlags = s.subtreeFlags & 0x47f00000, c === null ? (i = Ii(i, a, n, null), i.flags |= 2) : i = Ni(c, i), i.return = t, r.return = t, r.sibling = i, t.child = r, Rc(null, r), r = t.child, i = e.child.memoizedState, i === null ? i = Yc(n) : (a = i.cachePool, a === null ? a = Ka() : (s = ka._currentValue, a = a.parent === s ? a : {
			parent: s,
			pool: s
		}), i = {
			baseLanes: i.baseLanes | n,
			cachePool: a
		}), r.memoizedState = i, r.childLanes = Xc(e, o, n), t.memoizedState = Jc, Rc(e.child, r)) : (jo(t), n = e.child, e = n.sibling, n = Ni(n, {
			mode: "visible",
			children: r.children
		}), n.return = t, n.sibling = null, e !== null && (o = t.deletions, o === null ? (t.deletions = [e], t.flags |= 16) : o.push(e)), t.child = n, t.memoizedState = null, n);
	}
	function Qc(e, t) {
		return t = $c({
			mode: "visible",
			children: t
		}, e.mode), t.return = e, e.child = t;
	}
	function $c(e, t) {
		return e = ji(22, e, null, t), e.lanes = 0, e;
	}
	function el(e, t, n) {
		return lo(t, e.child, null, n), e = Qc(t, t.pendingProps.children), e.flags |= 2, t.memoizedState = null, e;
	}
	function tl(e, t, n, r, a, o, s, c) {
		if (n) return t.flags & 256 ? (jo(t), t.flags &= -257, el(e, t, c)) : t.memoizedState === null ? (Po(), o = a.fallback, s = t.mode, a = $c({
			mode: "visible",
			children: a.children
		}, s), o = Ii(o, s, c, null), o.flags |= 2, a.return = t, o.return = t, a.sibling = o, t.child = a, lo(t, e.child, null, c), a = t.child, a.memoizedState = Yc(c), a.childLanes = Xc(e, r, c), t.memoizedState = Jc, Rc(null, a)) : (Po(), t.child = e.child, t.flags |= 128, null);
		if (jo(t), sm(o)) {
			if (r = o.nextSibling && o.nextSibling.dataset, r) var l = r.dgst;
			return r = l, r !== "" && (a = Error(i(419)), a.stack = "", a.digest = r, fa({
				value: a,
				source: null,
				stack: null
			})), el(e, t, c);
		}
		if (Mc || ba(e, t, c, !1), r = (c & e.childLanes) !== 0, Mc || r) {
			if (wo.current !== null) return el(e, t, c);
			if (r = q, r !== null && (a = ht(r, c), a !== 0 && a !== s.retryLane)) throw s.retryLane = a, Ei(e, a), Pd(r, e, a), jc;
			return om(o) || Kd(), el(e, t, c);
		}
		return om(o) ? (t.flags |= 192, t.child = e.child, null) : (e = s.treeContext, V = lm(o.nextSibling), na = t, H = !0, ra = null, ia = !1, e !== null && ta(t, e), t = Qc(t, a.children), t.flags |= 0x8001000, t);
	}
	function nl(e, t, n) {
		e.lanes |= t;
		var r = e.alternate;
		r !== null && (r.lanes |= t), va(e.return, t, n);
	}
	function rl(e) {
		for (var t = null; e !== null;) {
			var n = e.alternate;
			n !== null && zo(n) === null && (t = e), e = e.sibling;
		}
		return t;
	}
	function il(e, t, n, r, i, a) {
		var o = e.memoizedState;
		o === null ? e.memoizedState = {
			isBackwards: t,
			rendering: null,
			renderingStartTime: 0,
			last: r,
			tail: n,
			tailMode: i,
			treeForkCount: a
		} : (o.isBackwards = t, o.rendering = null, o.renderingStartTime = 0, o.last = r, o.tail = n, o.tailMode = i, o.treeForkCount = a);
	}
	function al(e) {
		var t = e.child;
		for (e.child = null; t !== null;) {
			var n = t.sibling;
			t.sibling = e.child, e.child = t, t = n;
		}
	}
	function ol(e, t, n) {
		var r = t.pendingProps, i = r.revealOrder, a = r.tail;
		r = r.children;
		var o = Io.current;
		if (t.flags & 128) return Lo(t, o), null;
		var s = !!(o & 2);
		if (s ? (o = o & 1 | 2, t.flags |= 128) : o &= 1, Lo(t, o), i === "backwards" && e !== null ? (al(e), Nc(e, t, r, n), al(e)) : Nc(e, t, r, n), r = H ? Gi : 0, !s && e !== null && e.flags & 128) e: for (e = t.child; e !== null;) {
			if (e.tag === 13) e.memoizedState !== null && nl(e, n, t);
			else if (e.tag === 19) nl(e, n, t);
			else if (e.child !== null) {
				e.child.return = e, e = e.child;
				continue;
			}
			if (e === t) break;
			for (; e.sibling === null;) {
				if (e.return === null || e.return === t) break e;
				e = e.return;
			}
			e.sibling.return = e.return, e = e.sibling;
		}
		switch (i) {
			case "backwards":
				n = rl(t.child), n === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null, al(t)), il(t, !0, i, null, a, r);
				break;
			case "unstable_legacy-backwards":
				for (n = null, i = t.child, t.child = null; i !== null;) {
					if (e = i.alternate, e !== null && zo(e) === null) {
						t.child = i;
						break;
					}
					e = i.sibling, i.sibling = n, n = i, i = e;
				}
				il(t, !0, n, null, a, r);
				break;
			case "together":
				il(t, !1, null, null, void 0, r);
				break;
			case "independent":
				t.memoizedState = null;
				break;
			default: n = rl(t.child), n === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null), il(t, !1, i, n, a, r);
		}
		return t.child;
	}
	function sl(e, t, n) {
		var r = t.pendingProps;
		return ga(t, t.type, r.value), Nc(e, t, r.children, n), t.child;
	}
	function cl(e, t, n) {
		if (e !== null && (t.dependencies = e.dependencies), od |= t.lanes, (n & t.childLanes) === 0) {
			if (e !== null) {
				if (ba(e, t, n, !1), (n & t.childLanes) === 0) return null;
			} else return null;
		}
		if (e !== null && t.child !== e.child) throw Error(i(153));
		if (t.child !== null) {
			for (e = t.child, n = Ni(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null;) e = e.sibling, n = n.sibling = Ni(e, e.pendingProps), n.return = t;
			n.sibling = null;
		}
		return t.child;
	}
	function ll(e, t) {
		return (e.lanes & t) !== 0 || (e = e.dependencies, !!(e !== null && xa(e)));
	}
	function ul(e, t, n) {
		switch (t.tag) {
			case 3:
				we(t, t.stateNode.containerInfo), ga(t, ka, e.memoizedState.cache), ua();
				break;
			case 27:
			case 5:
				Ee(t);
				break;
			case 4:
				we(t, t.stateNode.containerInfo);
				break;
			case 10:
				ga(t, t.type, t.memoizedProps.value);
				break;
			case 31:
				if (t.memoizedState !== null) return t.flags |= 128, Mo(t), null;
				break;
			case 13:
				var r = t.memoizedState;
				if (r !== null) {
					if (r.dehydrated !== null) return jo(t), t.flags |= 128, null;
					r = ba(e, t, n, !1);
					var i = t.child.childLanes;
					return r || (n & i) !== 0 ? Zc(e, t, n) : (jo(t), e = cl(e, t, n), e === null ? null : e.sibling);
				}
				jo(t);
				break;
			case 19:
				if (t.flags & 128) return ol(e, t, n);
				if (i = !!(e.flags & 128), r = (n & t.childLanes) !== 0, r ||= (ba(e, t, n, !1), (n & t.childLanes) !== 0), i) {
					if (r) return ol(e, t, n);
					t.flags |= 128;
				}
				if (i = t.memoizedState, i !== null && (i.rendering = null, i.tail = null, i.lastEffect = null), Lo(t, Io.current), r) break;
				return null;
			case 22: return t.lanes = 0, Lc(e, t, n, t.pendingProps);
			case 24: ga(t, ka, e.memoizedState.cache);
		}
		return cl(e, t, n);
	}
	function dl(e, t, n) {
		if (e !== null) {
			if (e.memoizedProps !== t.pendingProps) Mc = !0;
			else {
				if (!ll(e, n) && !(t.flags & 128)) return Mc = !1, ul(e, t, n);
				Mc = !!(e.flags & 131072);
			}
		} else Mc = !1, H && t.flags & 1048576 && Qi(t, Gi, t.index);
		switch (t.lanes = 0, t.tag) {
			case 16:
				e: {
					var r = t.pendingProps;
					if (e = $a(t.elementType), t.type = e, typeof e == "function") Mi(e) ? (r = xc(e, r), t.tag = 1, t = Kc(null, t, e, r, n)) : (t.tag = 0, t = Wc(null, t, e, r, n));
					else {
						if (e != null) {
							var a = e.$$typeof;
							if (a === F) {
								t.tag = 11, t = Pc(null, t, e, r, n);
								break e;
							}
							if (a === re) {
								t.tag = 14, t = Fc(null, t, e, r, n);
								break e;
							}
							if (a === P) {
								t.tag = 10, t.type = e, t = sl(null, t, n);
								break e;
							}
						}
						throw t = pe(e) || e, Error(i(306, t, ""));
					}
				}
				return t;
			case 0: return Wc(e, t, t.type, t.pendingProps, n);
			case 1: return r = t.type, a = xc(r, t.pendingProps), Kc(e, t, r, a, n);
			case 3:
				e: {
					if (we(t, t.stateNode.containerInfo), e === null) throw Error(i(387));
					r = t.pendingProps;
					var o = t.memoizedState;
					a = o.element, mo(e, t), xo(t, r, null, n);
					var s = t.memoizedState;
					if (r = s.cache, ga(t, ka, r), r !== o.cache && ya(t, [ka], n, !0), bo(), r = s.element, o.isDehydrated) {
						if (o = {
							element: r,
							isDehydrated: !1,
							cache: s.cache
						}, t.updateQueue.baseState = o, t.memoizedState = o, t.flags & 256) {
							t = qc(e, t, r, n);
							break e;
						}
						if (r !== a) {
							a = Vi(Error(i(424)), t), fa(a), t = qc(e, t, r, n);
							break e;
						}
						for (e = t.stateNode.containerInfo, e = e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, V = lm(e.firstChild), na = t, H = !0, ra = null, ia = !0, n = uo(t, null, r, n), t.child = n; n;) n.flags = n.flags & -3 | 0x8001000, n = n.sibling;
					} else {
						if (ua(), r === a) {
							t = cl(e, t, n);
							break e;
						}
						Nc(e, t, r, n);
					}
					t = t.child;
				}
				return t;
			case 26: return Uc(e, t), e === null ? (n = Nm(t.type, null, t.pendingProps, null)) ? t.memoizedState = n : H || (t.stateNode = fp(t.type, t.pendingProps, Se.current, t)) : t.memoizedState = Nm(t.type, e.memoizedProps, t.pendingProps, e.memoizedState), null;
			case 27: return Ee(t), e === null && H && (r = t.stateNode = hm(t.type, t.pendingProps, Se.current), na = t, ia = !0, a = V, Sp(t.type) ? (um = a, V = lm(r.firstChild)) : V = a), Nc(e, t, t.pendingProps.children, n), Uc(e, t), e === null && (t.flags |= 4194304), t.child;
			case 5: return e === null && H && ((a = r = V) && (r = rm(r, t.type, t.pendingProps, ia), r === null ? a = !1 : (t.stateNode = r, na = t, V = lm(r.firstChild), ia = !1, a = !0)), a || oa(t)), Ee(t), a = t.type, o = t.pendingProps, s = e === null ? null : e.memoizedProps, r = o.children, pp(a, o) ? r = null : s !== null && pp(a, s) && (t.flags |= 32), t.memoizedState !== null && (a = Zo(e, t, es, null, null, n), sh._currentValue = a), Uc(e, t), Nc(e, t, r, n), t.child;
			case 6: return e === null && H && ((e = n = V) && (n = im(n, t.pendingProps, ia), n === null ? e = !1 : (t.stateNode = n, na = t, V = null, e = !0)), e || oa(t)), null;
			case 13: return Zc(e, t, n);
			case 4: return we(t, t.stateNode.containerInfo), r = t.pendingProps, e === null ? t.child = lo(t, null, r, n) : Nc(e, t, r, n), t.child;
			case 11: return Pc(e, t, t.type, t.pendingProps, n);
			case 7: return r = t.pendingProps, Uc(e, t), Nc(e, t, r, n), t.child;
			case 8:
			case 12: return Nc(e, t, t.pendingProps.children, n), t.child;
			case 10: return sl(e, t, n);
			case 9: return a = t.type._context, r = t.pendingProps.children, Sa(t), a = Ca(a), r = r(a), t.flags |= 1, Nc(e, t, r, n), t.child;
			case 14: return Fc(e, t, t.type, t.pendingProps, n);
			case 15: return Ic(e, t, t.type, t.pendingProps, n);
			case 19: return ol(e, t, n);
			case 31: return Hc(e, t, n);
			case 22: return Lc(e, t, n, t.pendingProps);
			case 24: return Sa(t), r = Ca(ka), e === null ? (a = Wa(), a === null && (a = q, o = Aa(), a.pooledCache = o, o.refCount++, o !== null && (a.pooledCacheLanes |= n), a = o), t.memoizedState = {
				parent: r,
				cache: a
			}, po(t), ga(t, ka, a)) : ((e.lanes & n) !== 0 && (mo(e, t), xo(t, null, null, n), bo()), a = e.memoizedState, o = t.memoizedState, a.parent === r ? (r = o.cache, ga(t, ka, r), r !== a.cache && ya(t, [ka], n, !0)) : (a = {
				parent: r,
				cache: r
			}, t.memoizedState = a, t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = a), ga(t, ka, r))), Nc(e, t, t.pendingProps.children, n), t.child;
			case 30: return t.stateNode === null && (t.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}), r = t.pendingProps, r.name != null && r.name !== "auto" ? t.flags |= e === null ? 18882560 : 18874368 : H && $i(t), e !== null && e.memoizedProps.name !== r.name ? t.flags |= 4194816 : Uc(e, t), Nc(e, t, r.children, n), t.child;
			case 29: throw t.pendingProps;
		}
		throw Error(i(156, t.tag));
	}
	function fl(e) {
		e.flags |= 4;
	}
	function pl(e, t, n, r, i) {
		var a;
		if ((a = !!(e.mode & 32)) && (a = n === null ? Jm(t, r) : Jm(t, r) && (r.src !== n.src || r.srcSet !== n.srcSet)), a) {
			if (e.flags |= 16777216, (i & 335544128) === i) {
				if (e.stateNode.complete) e.flags |= 8192;
				else if (Ud()) e.flags |= 8192;
				else throw eo = Xa, Ja;
			}
		} else e.flags &= -16777217;
	}
	function ml(e, t) {
		if (t.type !== "stylesheet" || t.state.loading & 4) e.flags &= -16777217;
		else if (e.flags |= 16777216, !Ym(t)) {
			if (Ud()) e.flags |= 8192;
			else throw eo = Xa, Ja;
		}
	}
	function hl(e, t) {
		t !== null && (e.flags |= 4), e.flags & 16384 && (t = e.tag === 22 ? 536870912 : lt(), e.lanes |= t, ud |= t);
	}
	function gl(e, t) {
		if (!H) switch (e.tailMode) {
			case "visible": break;
			case "collapsed":
				for (var n = e.tail, r = null; n !== null;) n.alternate !== null && (r = n), n = n.sibling;
				r === null ? t || e.tail === null ? e.tail = null : e.tail.sibling = null : r.sibling = null;
				break;
			default:
				for (t = e.tail, n = null; t !== null;) t.alternate !== null && (n = t), t = t.sibling;
				n === null ? e.tail = null : n.sibling = null;
		}
	}
	function _l(e) {
		var t = e.alternate !== null && e.alternate.child === e.child, n = 0, r = 0;
		if (t) for (var i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags & 0x47f00000, r |= i.flags & 0x47f00000, i.return = e, i = i.sibling;
		else for (i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags, r |= i.flags, i.return = e, i = i.sibling;
		return e.subtreeFlags |= r, e.childLanes = n, t;
	}
	function vl(e, t, n) {
		var r = t.pendingProps;
		switch (ea(t), t.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14:
			case 1: return _l(t), null;
			case 3: return n = t.stateNode, r = null, e !== null && (r = e.memoizedState.cache), t.memoizedState.cache !== r && (t.flags |= 2048), _a(ka), Te(), n.pendingContext && (n.context = n.pendingContext, n.pendingContext = null), (e === null || e.child === null) && (la(t) ? fl(t) : e === null || e.memoizedState.isDehydrated && !(t.flags & 256) || (t.flags |= 1024, da())), _l(t), null;
			case 26:
				var a = t.type, o = t.memoizedState;
				return e === null ? (fl(t), o === null ? (_l(t), pl(t, a, null, r, n)) : (_l(t), ml(t, o))) : o ? o === e.memoizedState ? (_l(t), t.flags &= -16777217) : (fl(t), _l(t), ml(t, o)) : (e = e.memoizedProps, e !== r && fl(t), _l(t), pl(t, a, e, r, n)), null;
			case 27:
				if (De(t), n = Se.current, a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && fl(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return _l(t), t.subtreeFlags &= -33554433, null;
					}
					e = be.current, la(t) ? sa(t, e) : (e = hm(a, r, n), t.stateNode = e, fl(t));
				}
				return _l(t), t.subtreeFlags &= -33554433, null;
			case 5:
				if (De(t), a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && fl(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return _l(t), t.subtreeFlags &= -33554433, null;
					}
					if (o = be.current, la(t)) sa(t, o);
					else {
						var s = lp(Se.current);
						switch (o) {
							case 1:
								o = s.createElementNS("http://www.w3.org/2000/svg", a);
								break;
							case 2:
								o = s.createElementNS("http://www.w3.org/1998/Math/MathML", a);
								break;
							default: switch (a) {
								case "svg":
									o = s.createElementNS("http://www.w3.org/2000/svg", a);
									break;
								case "math":
									o = s.createElementNS("http://www.w3.org/1998/Math/MathML", a);
									break;
								case "script":
									o = s.createElement("div"), o.innerHTML = "<script><\/script>", o = o.removeChild(o.firstChild);
									break;
								case "select":
									o = typeof r.is == "string" ? s.createElement("select", { is: r.is }) : s.createElement("select"), r.multiple ? o.multiple = !0 : r.size && (o.size = r.size);
									break;
								default: o = typeof r.is == "string" ? s.createElement(a, { is: r.is }) : s.createElement(a);
							}
						}
						o[xt] = t, o[St] = r;
						e: for (s = t.child; s !== null;) {
							if (s.tag === 5 || s.tag === 6) o.appendChild(s.stateNode);
							else if (s.tag !== 4 && s.tag !== 27 && s.child !== null) {
								s.child.return = s, s = s.child;
								continue;
							}
							if (s === t) break;
							for (; s.sibling === null;) {
								if (s.return === null || s.return === t) break e;
								s = s.return;
							}
							s.sibling.return = s.return, s = s.sibling;
						}
						switch (t.stateNode = o, np(o, a, r), a) {
							case "button":
							case "input":
							case "select":
							case "textarea":
								r = !!r.autoFocus;
								break;
							case "img":
								r = !0;
								break;
							default: r = !1;
						}
						r && fl(t);
					}
				}
				return _l(t), t.subtreeFlags &= -33554433, pl(t, t.type, e === null ? null : e.memoizedProps, t.pendingProps, n), null;
			case 6:
				if (e && t.stateNode != null) e.memoizedProps !== r && fl(t);
				else {
					if (typeof r != "string" && t.stateNode === null) throw Error(i(166));
					if (e = Se.current, la(t)) {
						if (e = t.stateNode, n = t.memoizedProps, r = null, a = na, a !== null) switch (a.tag) {
							case 27:
							case 5: r = a.memoizedProps;
						}
						e[xt] = t, e = !!(e.nodeValue === n || r !== null && !0 === r.suppressHydrationWarning || ep(e.nodeValue, n)), e || oa(t, !0);
					} else e = lp(e).createTextNode(r), e[xt] = t, t.stateNode = e;
				}
				return _l(t), null;
			case 31:
				if (n = t.memoizedState, e === null || e.memoizedState !== null) {
					if (r = la(t), n !== null) {
						if (e === null) {
							if (!r) throw Error(i(318));
							if (e = t.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(557));
							e[xt] = t;
						} else ua(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						_l(t), e = !1;
					} else n = da(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = n), e = !0;
					if (!e) return t.flags & 256 ? (Fo(t), t) : (Fo(t), null);
					if (t.flags & 128) throw Error(i(558));
				}
				return _l(t), null;
			case 13:
				if (r = t.memoizedState, e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
					if (a = la(t), r !== null && r.dehydrated !== null) {
						if (e === null) {
							if (!a) throw Error(i(318));
							if (a = t.memoizedState, a = a === null ? null : a.dehydrated, !a) throw Error(i(317));
							a[xt] = t;
						} else ua(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						_l(t), a = !1;
					} else a = da(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = a), a = !0;
					if (!a) return t.flags & 256 ? (Fo(t), t) : (Fo(t), null);
				}
				return Fo(t), t.flags & 128 ? (t.lanes = n, t) : (n = r !== null, e = e !== null && e.memoizedState !== null, n && (r = t.child, a = null, r.alternate !== null && r.alternate.memoizedState !== null && r.alternate.memoizedState.cachePool !== null && (a = r.alternate.memoizedState.cachePool.pool), o = null, r.memoizedState !== null && r.memoizedState.cachePool !== null && (o = r.memoizedState.cachePool.pool), o !== a && (r.flags |= 2048)), n !== e && n && (t.child.flags |= 8192), hl(t, t.updateQueue), _l(t), null);
			case 4: return Te(), e === null && Wf(t.stateNode.containerInfo), t.flags |= 67108864, _l(t), null;
			case 10: return _a(t.type), _l(t), null;
			case 19:
				if (Ro(t), r = t.memoizedState, r === null) return _l(t), null;
				if (a = !!(t.flags & 128), o = r.rendering, o === null) {
					if (a) gl(r, !1);
					else {
						if (ad !== 0 || e !== null && e.flags & 128) for (e = t.child; e !== null;) {
							if (o = zo(e), o !== null) {
								for (t.flags |= 128, gl(r, !1), e = o.updateQueue, t.updateQueue = e, hl(t, e), t.subtreeFlags = 0, e = n, n = t.child; n !== null;) Pi(n, e), n = n.sibling;
								return Lo(t, Io.current & 1 | 2), H && Zi(t, r.treeForkCount), t.child;
							}
							e = e.sibling;
						}
						r.tail !== null && ze() > gd && (t.flags |= 128, a = !0, gl(r, !1), t.lanes = 4194304);
					}
				} else {
					if (!a) {
						if (e = zo(o), e !== null) {
							if (t.flags |= 128, a = !0, e = e.updateQueue, t.updateQueue = e, hl(t, e), gl(r, !0), r.tail === null && r.tailMode !== "collapsed" && r.tailMode !== "visible" && !o.alternate && !H) return _l(t), null;
						} else 2 * ze() - r.renderingStartTime > gd && n !== 536870912 && (t.flags |= 128, a = !0, gl(r, !1), t.lanes = 4194304);
					}
					r.isBackwards ? (o.sibling = t.child, t.child = o) : (e = r.last, e === null ? t.child = o : e.sibling = o, r.last = o);
				}
				if (r.tail !== null) {
					e = r.tail;
					e: {
						for (n = e; n !== null;) {
							if (n.alternate !== null) {
								n = !1;
								break e;
							}
							n = n.sibling;
						}
						n = !0;
					}
					return r.rendering = e, r.tail = e.sibling, r.renderingStartTime = ze(), e.sibling = null, o = Io.current, o = a ? o & 1 | 2 : o & 1, r.tailMode === "visible" || r.tailMode === "collapsed" || !n || H ? Lo(t, o) : (n = o, R(ko, t), R(Io, n), Ao === null && (Ao = t)), H && Zi(t, r.treeForkCount), e;
				}
				return _l(t), null;
			case 22:
			case 23: return Fo(t), Oo(), r = t.memoizedState !== null, e === null ? r && (t.flags |= 8192) : e.memoizedState !== null !== r && (t.flags |= 8192), r ? n & 536870912 && !(t.flags & 128) && (_l(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : _l(t), n = t.updateQueue, n !== null && hl(t, n.retryQueue), n = null, e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), r = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (r = t.memoizedState.cachePool.pool), r !== n && (t.flags |= 2048), e !== null && ye(Ua), null;
			case 24: return n = null, e !== null && (n = e.memoizedState.cache), t.memoizedState.cache !== n && (t.flags |= 2048), _a(ka), _l(t), null;
			case 25: return null;
			case 30: return t.flags |= 33554432, _l(t), null;
		}
		throw Error(i(156, t.tag));
	}
	function yl(e, t) {
		switch (ea(t), t.tag) {
			case 1: return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 3: return _a(ka), Te(), e = t.flags, e & 65536 && !(e & 128) ? (t.flags = e & -65537 | 128, t) : null;
			case 26:
			case 27:
			case 5: return De(t), null;
			case 31:
				if (t.memoizedState !== null) {
					if (Fo(t), t.alternate === null) throw Error(i(340));
					ua();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 13:
				if (Fo(t), e = t.memoizedState, e !== null && e.dehydrated !== null) {
					if (t.alternate === null) throw Error(i(340));
					ua();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 19: return Ro(t), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, e = t.memoizedState, e !== null && (e.rendering = null, e.tail = null), t.flags |= 4, t) : null;
			case 4: return Te(), null;
			case 10: return _a(t.type), null;
			case 22:
			case 23: return Fo(t), Oo(), e !== null && ye(Ua), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 24: return _a(ka), null;
			default: return null;
		}
	}
	function bl(e, t) {
		switch (ea(t), t.tag) {
			case 3:
				_a(ka), Te();
				break;
			case 26:
			case 27:
			case 5:
				De(t);
				break;
			case 4:
				Te();
				break;
			case 31:
				t.memoizedState !== null && Fo(t);
				break;
			case 13:
				Fo(t);
				break;
			case 19:
				Ro(t);
				break;
			case 10:
				_a(t.type);
				break;
			case 22:
			case 23:
				Fo(t), Oo(), e !== null && ye(Ua);
				break;
			case 24: _a(ka);
		}
	}
	function xl(e, t) {
		try {
			var n = t.updateQueue, r = n === null ? null : n.lastEffect;
			if (r !== null) {
				var i = r.next;
				n = i;
				do {
					if ((n.tag & e) === e) {
						r = void 0;
						var a = n.create, o = n.inst;
						r = a(), o.destroy = r;
					}
					n = n.next;
				} while (n !== i);
			}
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function Sl(e, t, n) {
		try {
			var r = t.updateQueue, i = r === null ? null : r.lastEffect;
			if (i !== null) {
				var a = i.next;
				r = a;
				do {
					if ((r.tag & e) === e) {
						var o = r.inst, s = o.destroy;
						if (s !== void 0) {
							o.destroy = void 0, i = t;
							var c = n, l = s;
							try {
								l();
							} catch (e) {
								Z(i, c, e);
							}
						}
					}
					r = r.next;
				} while (r !== a);
			}
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function Cl(e) {
		var t = e.updateQueue;
		if (t !== null) {
			var n = e.stateNode;
			try {
				Co(t, n);
			} catch (t) {
				Z(e, e.return, t);
			}
		}
	}
	function wl(e, t, n) {
		n.props = xc(e.type, e.memoizedProps), n.state = e.memoizedState;
		try {
			n.componentWillUnmount();
		} catch (n) {
			Z(e, t, n);
		}
	}
	function Tl(e, t) {
		try {
			var n = e.ref;
			if (n !== null) {
				switch (e.tag) {
					case 26:
					case 27:
					case 5:
						var r = e.stateNode;
						break;
					case 30:
						var i = e.stateNode, a = gi(e.memoizedProps, i);
						(i.ref === null || i.ref.name !== a) && (i.ref = Pp(a)), r = i.ref;
						break;
					case 7:
						if (e.stateNode === null) {
							var o = new Fp(e);
							h(e.child, !1, Qp, o, void 0, void 0), e.stateNode = o;
						}
						r = e.stateNode;
						break;
					default: r = e.stateNode;
				}
				typeof n == "function" ? e.refCleanup = n(r) : n.current = r;
			}
		} catch (n) {
			Z(e, t, n);
		}
	}
	function El(e, t) {
		var n = e.ref, r = e.refCleanup;
		if (n !== null) {
			if (typeof r == "function") try {
				r();
			} catch (n) {
				Z(e, t, n);
			} finally {
				e.refCleanup = null, e = e.alternate, e != null && (e.refCleanup = null);
			}
			else if (typeof n == "function") try {
				n(null);
			} catch (n) {
				Z(e, t, n);
			}
			else n.current = null;
		}
	}
	function Dl(e, t) {
		if ((e.tag === 5 || e.tag === 27 || e.tag === 6) && e.alternate === null && t !== null) for (var n = 0; n < t.length; n++) em(e.stateNode, t[n]);
	}
	function Ol(e) {
		for (var t = e.return; t !== null && (jl(t) && em(e.stateNode, t.stateNode), !Al(t));) t = t.return;
	}
	function kl(e) {
		for (var t = e.return; t !== null && (jl(t) && tm(e.stateNode, t.stateNode), !Al(t));) t = t.return;
	}
	function Al(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 27;
	}
	function jl(e) {
		return e && e.tag === 7 && e.stateNode !== null;
	}
	function Ml(e) {
		var t = e.type, n = e.memoizedProps, r = e.stateNode;
		try {
			switch (t) {
				case "button":
				case "input":
				case "select":
				case "textarea":
					n.autoFocus && r.focus();
					break;
				case "img": n.src ? r.src = n.src : n.srcSet && (r.srcset = n.srcSet);
			}
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	function Nl(e, t, n) {
		try {
			var r = e.stateNode;
			ip(r, e.type, n, t), r[St] = t;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	function Pl(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 26 || e.tag === 27 && Sp(e.type) || e.tag === 4;
	}
	function Fl(e) {
		e: for (;;) {
			for (; e.sibling === null;) {
				if (e.return === null || Pl(e.return)) return null;
				e = e.return;
			}
			for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18;) {
				if (e.tag === 27 && Sp(e.type) || e.flags & 2 || e.child === null || e.tag === 4) continue e;
				e.child.return = e, e = e.child;
			}
			if (!(e.flags & 2)) return e.stateNode;
		}
	}
	function Il(e, t, n, r) {
		var i = e.tag;
		if (i === 5 || i === 6) i = e.stateNode, t ? (n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n).insertBefore(i, t) : (t = n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n, t.appendChild(i), n = n._reactRootContainer, n != null || t.onclick !== null || (t.onclick = _n)), Dl(e, r), B = !0;
		else if (i !== 4 && (i === 27 && (Dl(e, r), r = null, Sp(e.type) && (n = e.stateNode, t = null)), e = e.child, e !== null)) for (Il(e, t, n, r), e = e.sibling; e !== null;) Il(e, t, n, r), e = e.sibling;
	}
	function Ll(e, t, n, r) {
		var i = e.tag;
		if (i === 5 || i === 6) i = e.stateNode, t ? n.insertBefore(i, t) : n.appendChild(i), Dl(e, r), B = !0;
		else if (i !== 4 && (i === 27 && (Dl(e, r), r = null, Sp(e.type) && (n = e.stateNode)), e = e.child, e !== null)) for (Ll(e, t, n, r), e = e.sibling; e !== null;) Ll(e, t, n, r), e = e.sibling;
	}
	function Rl(e) {
		var t = e.stateNode, n = e.memoizedProps;
		try {
			for (var r = e.type, i = t.attributes; i.length;) t.removeAttributeNode(i[0]);
			np(t, r, n), t[xt] = e, t[St] = n;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	var zl = !1, Bl = null;
	function Vl(e) {
		(e.tag === 30 || e.subtreeFlags & 33554432) && (zl = !0);
	}
	var Hl = null;
	function Ul() {
		var e = Hl;
		return Hl = null, e;
	}
	var Wl = 0;
	function Gl(e, t, n, r, i) {
		return Wl = 0, Kl(e.child, t, n, r, i);
	}
	function Kl(e, t, n, r, i) {
		for (var a = !1; e !== null;) {
			if (e.tag === 5) {
				var o = e.stateNode;
				if (r !== null) {
					var s = Op(o);
					r.push(s), s.view && (a = !0);
				} else a || Op(o).view && (a = !0);
				zl = !0, Tp(o, Wl === 0 ? t : t + "_" + Wl, n), Wl++;
			} else e.tag === 22 && e.memoizedState !== null || e.tag === 30 && i || Kl(e.child, t, n, r, i) && (a = !0);
			e = e.sibling;
		}
		return a;
	}
	function ql(e, t) {
		for (; e !== null;) e.tag === 5 ? Ep(e.stateNode, e.memoizedProps) : e.tag === 22 && e.memoizedState !== null || e.tag === 30 && t || ql(e.child, t), e = e.sibling;
	}
	function Jl(e) {
		if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
			if ((e.tag !== 22 || e.memoizedState === null) && (Jl(e), e.tag === 30 && e.flags & 18874368 && e.stateNode.paired)) {
				var t = e.memoizedProps;
				if (t.name == null || t.name === "auto") throw Error(i(544));
				var n = t.name;
				t = vi(t.default, t.share), t !== "none" && (Gl(e, n, t, null, !1) || ql(e.child, !1));
			}
			e = e.sibling;
		}
	}
	function Yl(e, t) {
		if (e.tag === 30) {
			var n = e.stateNode, r = e.memoizedProps, i = gi(r, n), a = vi(r.default, n.paired ? r.share : r.enter);
			a === "none" ? Jl(e) : Gl(e, i, a, null, !1) ? (Jl(e), n.paired || t || Nd(e, r.onEnter)) : ql(e.child, !1);
		} else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) Yl(e, t), e = e.sibling;
		else Jl(e);
	}
	function Xl(e) {
		if (Bl !== null && Bl.size !== 0) {
			var t = Bl;
			if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
				if (e.tag !== 22 || e.memoizedState === null) {
					if (e.tag === 30 && e.flags & 18874368) {
						var n = e.memoizedProps, r = n.name;
						if (r != null && r !== "auto") {
							var i = t.get(r);
							if (i !== void 0) {
								var a = vi(n.default, n.share);
								if (a !== "none" && (Gl(e, r, a, null, !1) ? (a = e.stateNode, i.paired = a, a.paired = i, Nd(e, n.onShare)) : ql(e.child, !1)), t.delete(r), t.size === 0) break;
							}
						}
					}
					Xl(e);
				}
				e = e.sibling;
			}
		}
	}
	function Zl(e) {
		if (e.tag === 30) {
			var t = e.memoizedProps, n = gi(t, e.stateNode), r = Bl === null ? void 0 : Bl.get(n), i = vi(t.default, r === void 0 ? t.exit : t.share);
			i !== "none" && (Gl(e, n, i, null, !1) ? r === void 0 ? Nd(e, t.onExit) : (i = e.stateNode, r.paired = i, i.paired = r, Bl.delete(n), Nd(e, t.onShare)) : ql(e.child, !1)), Bl !== null && Xl(e);
		} else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) Zl(e), e = e.sibling;
		else Bl !== null && Xl(e);
	}
	function Ql(e) {
		for (e = e.child; e !== null;) {
			if (e.tag === 30) {
				var t = e.memoizedProps, n = gi(t, e.stateNode);
				t = vi(t.default, t.update), e.flags &= -5, t !== "none" && Gl(e, n, t, e.memoizedState = [], !1);
			} else e.subtreeFlags & 33554432 && Ql(e);
			e = e.sibling;
		}
	}
	function $l(e) {
		if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
			if (e.tag !== 22 || e.memoizedState === null) {
				if (e.tag === 30 && e.flags & 18874368) {
					var t = e.stateNode;
					t.paired !== null && (t.paired = null, ql(e.child, !1));
				}
				$l(e);
			}
			e = e.sibling;
		}
	}
	function eu(e) {
		if (e.tag === 30) e.stateNode.paired = null, ql(e.child, !1), $l(e);
		else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) eu(e), e = e.sibling;
		else $l(e);
	}
	function tu(e) {
		for (e = e.child; e !== null;) e.tag === 30 ? ql(e.child, !1) : e.subtreeFlags & 33554432 && tu(e), e = e.sibling;
	}
	function nu(e, t, n, r, i, a, o) {
		for (var s = !1; t !== null;) {
			if (t.tag === 5) {
				var c = t.stateNode;
				if (a !== null && Wl < a.length) {
					var l = a[Wl], u = Op(c);
					(l.view || u.view) && (s = !0);
					var d;
					if (d = !(e.flags & 4)) {
						if (u.clip) d = !0;
						else {
							d = l.rect;
							var f = u.rect;
							d = d.y !== f.y || d.x !== f.x || d.height !== f.height || d.width !== f.width;
						}
					}
					d && (e.flags |= 4), u.abs ? u = !l.abs : (l = l.rect, u = u.rect, u = l.height !== u.height || l.width !== u.width), u && (e.flags |= 32);
				} else e.flags |= 32;
				e.flags & 4 && Tp(c, Wl === 0 ? n : n + "_" + Wl, i), s && e.flags & 4 || (Hl === null && (Hl = []), Hl.push(c, Wl === 0 ? r : r + "_" + Wl, t.memoizedProps)), Wl++;
			} else (t.tag !== 22 || t.memoizedState === null) && (t.tag === 30 && o ? e.flags |= t.flags & 32 : nu(e, t.child, n, r, i, a, o) && (s = !0));
			t = t.sibling;
		}
		return s;
	}
	function ru(e, t) {
		for (e = e.child; e !== null;) {
			if (e.tag === 30) {
				var n = e.memoizedProps, r = e.stateNode, i = gi(n, r), a = vi(n.default, n.update);
				if (t) {
					r = r.clones;
					var o = r === null ? null : r.map(kp);
				} else o = e.memoizedState, e.memoizedState = null;
				r = e;
				var s = e.child;
				Wl = 0, i = nu(r, s, i, i, a, o, !1), e.flags & 4 && i && (t || Nd(e, n.onUpdate));
			} else e.subtreeFlags & 33554432 && ru(e, t);
			e = e.sibling;
		}
	}
	var iu = !1, G = !1, au = !1, ou = !1, su = typeof WeakSet == "function" ? WeakSet : Set, cu = null, lu = !1, uu = !1, du = !1, fu = !1;
	function pu(e, t, n) {
		if (e = e.containerInfo, sp = gh, e = Kr(e), qr(e)) {
			if ("selectionStart" in e) var r = {
				start: e.selectionStart,
				end: e.selectionEnd
			};
			else e: {
				r = (r = e.ownerDocument) && r.defaultView || window;
				var i = r.getSelection && r.getSelection();
				if (i && i.rangeCount !== 0) {
					r = i.anchorNode;
					var a = i.anchorOffset, o = i.focusNode;
					i = i.focusOffset;
					try {
						r.nodeType, o.nodeType;
					} catch {
						r = null;
						break e;
					}
					var s = 0, c = -1, l = -1, u = 0, d = 0, f = e, p = null;
					t: for (;;) {
						for (var m; f !== r || a !== 0 && f.nodeType !== 3 || (c = s + a), f !== o || i !== 0 && f.nodeType !== 3 || (l = s + i), f.nodeType === 3 && (s += f.nodeValue.length), (m = f.firstChild) !== null;) p = f, f = m;
						for (;;) {
							if (f === e) break t;
							if (p === r && ++u === a && (c = s), p === o && ++d === i && (l = s), (m = f.nextSibling) !== null) break;
							f = p, p = f.parentNode;
						}
						f = m;
					}
					r = c === -1 || l === -1 ? null : {
						start: c,
						end: l
					};
				} else r = null;
			}
			r ||= {
				start: 0,
				end: 0
			};
		} else r = null;
		for (cp = {
			focusedElem: e,
			selectionRange: r
		}, gh = !1, n = (n & 335544064) === n, cu = t, t = n ? 9270 : 1024; cu !== null;) {
			if (e = cu, n && (r = e.deletions, r !== null)) for (a = 0; a < r.length; a++) n && Zl(r[a]);
			if (e.alternate === null && e.flags & 2) n && Vl(e), mu(n);
			else {
				if (e.tag === 22) {
					if (r = e.alternate, e.memoizedState !== null) {
						r !== null && r.memoizedState === null && n && Zl(r), mu(n);
						continue;
					}
					if (r !== null && r.memoizedState !== null) {
						n && Vl(e), mu(n);
						continue;
					}
				}
				r = e.child, (e.subtreeFlags & t) !== 0 && r !== null ? (r.return = e, cu = r) : (n && Ql(e), mu(n));
			}
		}
		Bl = null;
	}
	function mu(e) {
		for (; cu !== null;) {
			var t = cu, n = e, r = t.alternate, a = t.flags;
			switch (t.tag) {
				case 0:
				case 11:
				case 15: break;
				case 1:
					if (a & 1024 && r !== null) {
						n = void 0, a = r.memoizedProps, r = r.memoizedState;
						var o = t.stateNode;
						try {
							var s = xc(t.type, a);
							n = o.getSnapshotBeforeUpdate(s, r), o.__reactInternalSnapshotBeforeUpdate = n;
						} catch (e) {
							Z(t, t.return, e);
						}
					}
					break;
				case 3:
					if (a & 1024) {
						if (r = t.stateNode.containerInfo, n = r.nodeType, n === 9) nm(r);
						else if (n === 1) switch (r.nodeName) {
							case "HEAD":
							case "HTML":
							case "BODY":
								nm(r);
								break;
							default: r.textContent = "";
						}
					}
					break;
				case 5:
				case 26:
				case 27:
				case 6:
				case 4:
				case 17: break;
				case 30:
					n && r !== null && (n = gi(r.memoizedProps, r.stateNode), a = t.memoizedProps, a = vi(a.default, a.update), a !== "none" && Gl(r, n, a, r.memoizedState = [], !0));
					break;
				default: if (a & 1024) throw Error(i(163));
			}
			if (r = t.sibling, r !== null) {
				r.return = t.return, cu = r;
				break;
			}
			cu = t.return;
		}
	}
	function hu(e, t, n) {
		var r = n.flags;
		switch (n.tag) {
			case 0:
			case 11:
			case 15:
				Fu(e, n), r & 4 && xl(5, n);
				break;
			case 1:
				if (Fu(e, n), r & 4) {
					if (e = n.stateNode, t === null) try {
						e.componentDidMount();
					} catch (e) {
						Z(n, n.return, e);
					}
					else {
						var i = xc(n.type, t.memoizedProps);
						t = t.memoizedState;
						try {
							e.componentDidUpdate(i, t, e.__reactInternalSnapshotBeforeUpdate);
						} catch (e) {
							Z(n, n.return, e);
						}
					}
				}
				r & 64 && Cl(n), r & 512 && Tl(n, n.return);
				break;
			case 3:
				if (Fu(e, n), r & 64 && (e = n.updateQueue, e !== null)) {
					if (t = null, n.child !== null) switch (n.child.tag) {
						case 27:
						case 5:
						case 1: t = n.child.stateNode;
					}
					try {
						Co(e, t);
					} catch (e) {
						Z(n, n.return, e);
					}
				}
				break;
			case 27: t === null && r & 4 && Rl(n);
			case 26:
			case 5:
				Fu(e, n), t === null && r & 4 && Ml(n), r & 512 && Tl(n, n.return);
				break;
			case 12:
				Fu(e, n);
				break;
			case 31:
				Fu(e, n), r & 4 && wu(e, n);
				break;
			case 13:
				Fu(e, n), r & 4 && Tu(e, n), r & 64 && (e = n.memoizedState, e !== null && (e = e.dehydrated, e !== null && (n = _f.bind(null, n), cm(e, n))));
				break;
			case 22:
				if (r = n.memoizedState !== null || iu, !r) {
					var a = t !== null && t.memoizedState !== null || G;
					t = iu, i = G, iu = r, (G = a) && !i ? (r = 2, n.subtreeFlags & 8772 && (r |= 1), Lu(e, n, r)) : Fu(e, n), iu = t, G = i;
				}
				break;
			case 30:
				Fu(e, n), r & 512 && Tl(n, n.return);
				break;
			case 7: r & 512 && Tl(n, n.return);
			default: Fu(e, n);
		}
	}
	function gu(e, t) {
		for (e = e.child; e !== null;) _u(e, t), e = e.sibling;
	}
	function _u(e, t) {
		switch (e.tag) {
			case 5:
			case 26:
				try {
					var n = e.stateNode;
					if (t) {
						var r = n.style;
						typeof r.setProperty == "function" ? r.setProperty("display", "none", "important") : r.display = "none";
					} else {
						var i = e.stateNode, a = e.memoizedProps.style, o = a != null && a.hasOwnProperty("display") ? a.display : null;
						i.style.display = o == null || typeof o == "boolean" ? "" : ("" + o).trim();
					}
				} catch (t) {
					Z(e, e.return, t);
				}
				vu(e, t);
				break;
			case 6:
				try {
					e.stateNode.nodeValue = t ? "" : e.memoizedProps, B = !0;
				} catch (t) {
					Z(e, e.return, t);
				}
				break;
			case 18:
				try {
					var s = e.stateNode;
					t ? wp(s, !0) : wp(e.stateNode, !1);
				} catch (t) {
					Z(e, e.return, t);
				}
				break;
			case 22:
			case 23:
				e.memoizedState === null && gu(e, t);
				break;
			default: gu(e, t);
		}
	}
	function vu(e, t) {
		if (e.subtreeFlags & 67108864) for (e = e.child; e !== null;) {
			e: {
				var n = e, r = t;
				switch (n.tag) {
					case 4:
						_u(n, r);
						break e;
					case 22:
						n.memoizedState === null && vu(n, r);
						break e;
					default: vu(n, r);
				}
			}
			e = e.sibling;
		}
	}
	function yu(e) {
		var t = e.alternate;
		t !== null && (e.alternate = null, yu(t)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (t = e.stateNode, t !== null && At(t)), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null;
	}
	var bu = null, xu = !1;
	function Su(e, t, n) {
		for (n = n.child; n !== null;) Cu(e, t, n), n = n.sibling;
	}
	function Cu(e, t, n) {
		if (Ye && typeof Ye.onCommitFiberUnmount == "function") try {
			Ye.onCommitFiberUnmount(Je, n);
		} catch {}
		switch (n.tag) {
			case 26:
				G || El(n, t), Su(e, t, n), n.memoizedState ? n.memoizedState.count-- : n.stateNode && !G && (n = n.stateNode, n.parentNode.removeChild(n));
				break;
			case 27:
				G || El(n, t), kl(n);
				var r = bu, i = xu;
				Sp(n.type) && (bu = n.stateNode, xu = !1), Su(e, t, n), gm(n.stateNode, n.type, n.memoizedProps), bu = r, xu = i;
				break;
			case 5: G || El(n, t), kl(n);
			case 6:
				if (n.tag === 6 && kl(n), r = bu, i = xu, bu = null, Su(e, t, n), bu = r, xu = i, bu !== null) {
					if (xu) try {
						(bu.nodeType === 9 ? bu.body : bu.nodeName === "HTML" ? bu.ownerDocument.body : bu).removeChild(n.stateNode), B = !0;
					} catch (e) {
						Z(n, t, e);
					}
					else try {
						bu.removeChild(n.stateNode), B = !0;
					} catch (e) {
						Z(n, t, e);
					}
				}
				break;
			case 18:
				bu !== null && (xu ? (e = bu, Cp(e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, n.stateNode), Hh(e)) : Cp(bu, n.stateNode));
				break;
			case 4:
				r = bu, i = xu, bu = n.stateNode.containerInfo, xu = !0, Su(e, t, n), bu = r, xu = i;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				Sl(2, n, t), G || Sl(4, n, t), Su(e, t, n);
				break;
			case 1:
				G || (El(n, t), r = n.stateNode, typeof r.componentWillUnmount == "function" && wl(n, t, r)), Su(e, t, n);
				break;
			case 21:
				Su(e, t, n);
				break;
			case 22:
				G = (r = G) || n.memoizedState !== null, Su(e, t, n), G = r;
				break;
			case 30:
				El(n, t), Su(e, t, n);
				break;
			case 7:
				G || El(n, t), Su(e, t, n);
				break;
			default: Su(e, t, n);
		}
	}
	function wu(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null))) {
			e = e.dehydrated;
			try {
				Hh(e);
			} catch (e) {
				Z(t, t.return, e);
			}
		}
	}
	function Tu(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null && (e = e.dehydrated, e !== null)))) try {
			Hh(e);
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function Eu(e) {
		switch (e.tag) {
			case 31:
			case 13:
			case 19:
				var t = e.stateNode;
				return t === null && (t = e.stateNode = new su()), t;
			case 22: return e = e.stateNode, t = e._retryCache, t === null && (t = e._retryCache = new su()), t;
			default: throw Error(i(435, e.tag));
		}
	}
	function Du(e, t) {
		var n = Eu(e);
		t.forEach(function(t) {
			if (!n.has(t)) {
				n.add(t);
				var r = vf.bind(null, e, t);
				t.then(r, r);
			}
		});
	}
	function Ou(e, t, n) {
		var r = t.deletions;
		if (r !== null) for (var a = 0; a < r.length; a++) {
			var o = r[a], s = e, c = t, l = c;
			e: for (; l !== null;) {
				switch (l.tag) {
					case 27:
						if (Sp(l.type)) {
							bu = l.stateNode, xu = !1;
							break e;
						}
						break;
					case 5:
						bu = l.stateNode, xu = !1;
						break e;
					case 3:
					case 4:
						bu = l.stateNode.containerInfo, xu = !0;
						break e;
				}
				l = l.return;
			}
			if (bu === null) throw Error(i(160));
			Cu(s, c, o), bu = null, xu = !1, s = o.alternate, s !== null && (s.return = null), o.return = null;
		}
		if (t.subtreeFlags & 13886) for (t = t.child; t !== null;) Au(t, e, n), t = t.sibling;
	}
	var ku = null;
	function Au(e, t, n) {
		var r = e.alternate, a = e.flags;
		switch (e.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				if (a & 4 && (r = e.updateQueue, r = r === null ? null : r.events, r !== null)) for (var o = 0; o < r.length; o++) {
					var s = r[o];
					s.ref.impl = s.nextImpl;
				}
				Ou(t, e, n), ju(e), a & 4 && (Sl(3, e, e.return), xl(3, e), Sl(5, e, e.return));
				break;
			case 1:
				Ou(t, e, n), ju(e), a & 512 && (G || r === null || El(r, r.return)), a & 64 && iu && (e = e.updateQueue, e !== null && (t = e.callbacks, t !== null && (n = e.shared.hiddenCallbacks, e.shared.hiddenCallbacks = n === null ? t : n.concat(t))));
				break;
			case 26:
				if (o = ku, Ou(t, e, n), ju(e), a & 512 && (G || r === null || El(r, r.return)), a & 4) {
					if (a = r === null ? null : r.memoizedState, n = e.memoizedState, r === null) {
						if (n === null) {
							if (e.stateNode === null) {
								if (iu) e.stateNode = fp(e.type, e.memoizedProps, t.containerInfo, e);
								else {
									e: {
										t = e.type, n = e.memoizedProps, a = o.ownerDocument || o;
										t: switch (t) {
											case "title":
												r = a.getElementsByTagName("title")[0], (!r || r[Ot] || r[xt] || r.namespaceURI === "http://www.w3.org/2000/svg" || r.hasAttribute("itemprop")) && (r = a.createElement(t), a.head.insertBefore(r, a.querySelector("head > title"))), np(r, t, n), r[xt] = e, Ft(r), t = r;
												break e;
											case "link":
												if (o = Gm("link", "href", a).get(t + (n.href || ""))) {
													for (s = 0; s < o.length; s++) if (r = o[s], r.getAttribute("href") === (n.href == null || n.href === "" ? null : n.href) && r.getAttribute("rel") === (n.rel == null ? null : n.rel) && r.getAttribute("title") === (n.title == null ? null : n.title) && r.getAttribute("crossorigin") === (n.crossOrigin == null ? null : n.crossOrigin)) {
														o.splice(s, 1);
														break t;
													}
												}
												r = a.createElement(t), np(r, t, n), a.head.appendChild(r);
												break;
											case "meta":
												if (o = Gm("meta", "content", a).get(t + (n.content || ""))) {
													for (s = 0; s < o.length; s++) if (r = o[s], r.getAttribute("content") === (n.content == null ? null : "" + n.content) && r.getAttribute("name") === (n.name == null ? null : n.name) && r.getAttribute("property") === (n.property == null ? null : n.property) && r.getAttribute("http-equiv") === (n.httpEquiv == null ? null : n.httpEquiv) && r.getAttribute("charset") === (n.charSet == null ? null : n.charSet)) {
														o.splice(s, 1);
														break t;
													}
												}
												r = a.createElement(t), np(r, t, n), a.head.appendChild(r);
												break;
											default: throw Error(i(468, t));
										}
										r[xt] = e, Ft(r), t = r;
									}
									e.stateNode = t;
								}
							} else iu || Km(o, e.type, e.stateNode);
						} else e.stateNode = Bm(o, n, e.memoizedProps);
					} else a === n ? n === null && e.stateNode !== null && Nl(e, e.memoizedProps, r.memoizedProps) : (a === null ? (t = r.stateNode, t === null || G || t.parentNode.removeChild(t)) : a.count--, n === null ? iu || Km(o, e.type, e.stateNode) : Bm(o, n, e.memoizedProps));
				}
				break;
			case 27:
				Ou(t, e, n), ju(e), a & 512 && (G || r === null || El(r, r.return)), r !== null && a & 4 && Nl(e, e.memoizedProps, r.memoizedProps);
				break;
			case 5:
				if (o = au, au = !1, Ou(t, e, n), au = o, ju(e), a & 512 && (G || r === null || El(r, r.return)), e.flags & 32) {
					t = e.stateNode;
					try {
						ln(t, ""), B = !0;
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				a & 4 && e.stateNode != null && (t = e.memoizedProps, Nl(e, t, r === null ? t : r.memoizedProps)), a & 1024 && (ou = !0);
				break;
			case 6:
				if (Ou(t, e, n), ju(e), a & 4) {
					if (e.stateNode === null) throw Error(i(162));
					t = e.memoizedProps, n = e.stateNode;
					try {
						n.nodeValue = t, B = !0;
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				break;
			case 3:
				if (B = !1, Wm = null, o = ku, ku = bm(t.containerInfo), Ou(t, e, n), ku = o, ju(e), a & 4 && r !== null && r.memoizedState.isDehydrated) try {
					Hh(t.containerInfo);
				} catch (t) {
					Z(e, e.return, t);
				}
				ou && (ou = !1, Mu(e)), B = !1;
				break;
			case 4:
				a = au, au = iu, r = Gt(), o = ku, ku = bm(e.stateNode.containerInfo), Ou(t, e, n), ju(e), ku = o, B && uu && (du = !0), B = r, au = a;
				break;
			case 12:
				Ou(t, e, n), ju(e);
				break;
			case 31:
				Ou(t, e, n), ju(e), a & 4 && (t = e.updateQueue, t !== null && (e.updateQueue = null, Du(e, t)));
				break;
			case 13:
				Ou(t, e, n), ju(e), e.child.flags & 8192 && e.memoizedState !== null != (r !== null && r.memoizedState !== null) && (md = ze()), a & 4 && (t = e.updateQueue, t !== null && (e.updateQueue = null, Du(e, t)));
				break;
			case 22:
				o = e.memoizedState !== null, s = r !== null && r.memoizedState !== null;
				var c = iu, l = G, u = au;
				iu = c || o, au = u || o, G = l || s, Ou(t, e, n), G = l, au = u, iu = c, ju(e), a & 8192 && (t = e.stateNode, t._visibility = o ? t._visibility & -2 : t._visibility | 1, !o || r === null || s || iu || G || (t = s || G, n = iu, r = G, iu = o || iu, G = t, Iu(e, 2), iu = n, G = r), !o && au || gu(e, o)), a & 4 && (t = e.updateQueue, t !== null && (n = t.retryQueue, n !== null && (t.retryQueue = null, Du(e, n))));
				break;
			case 19:
				Ou(t, e, n), ju(e), a & 4 && (t = e.updateQueue, t !== null && (e.updateQueue = null, Du(e, t)));
				break;
			case 30:
				a & 512 && (G || r === null || El(r, r.return)), a = Gt(), o = uu, s = (n & 335544064) === n, c = e.memoizedProps, uu = s && vi(c.default, c.update) !== "none", Ou(t, e, n), ju(e), s && r !== null && B && (e.flags |= 4), uu = o, B = a;
				break;
			case 21: break;
			case 7: a & 512 && (G || r === null || El(r, r.return)), r && r.stateNode !== null && (r.stateNode._fragmentFiber = e);
			default: Ou(t, e, n), ju(e);
		}
	}
	function ju(e) {
		var t = e.flags;
		if (t & 2) {
			try {
				for (var n, r = e.return; r !== null;) {
					if (Pl(r)) {
						n = r;
						break;
					}
					r = r.return;
				}
				r = null;
				for (var a = e.return; a !== null;) {
					if (jl(a)) {
						var o = a.stateNode;
						r === null ? r = [o] : r.push(o);
					}
					if (Al(a)) break;
					a = a.return;
				}
				var s = r;
				if (n == null) throw Error(i(160));
				switch (n.tag) {
					case 27:
						var c = n.stateNode;
						Ll(e, Fl(e), c, s);
						break;
					case 5:
						var l = n.stateNode;
						n.flags & 32 && (ln(l, ""), n.flags &= -33), Ll(e, Fl(e), l, s);
						break;
					case 3:
					case 4:
						var u = n.stateNode.containerInfo;
						Il(e, Fl(e), u, s);
						break;
					default: throw Error(i(161));
				}
			} catch (t) {
				Z(e, e.return, t);
			}
			e.flags &= -3;
		}
		t & 4096 && (e.flags &= -4097);
	}
	function Mu(e) {
		if (e.subtreeFlags & 1024) for (e = e.child; e !== null;) {
			var t = e;
			Mu(t), t.tag === 5 && t.flags & 1024 && (t = t.stateNode, gh = !0, t.reset(), gh = !1), e = e.sibling;
		}
	}
	function Nu(e, t) {
		if (t.subtreeFlags & 9270) for (t = t.child; t !== null;) Pu(t, e), t = t.sibling;
		else ru(t, !1);
	}
	function Pu(e, t) {
		var n = e.alternate;
		if (n === null) Yl(e, !1);
		else switch (e.tag) {
			case 3:
				if (fu = lu = !1, Ul(), Nu(t, e), !lu && !du) {
					if (e = Hl, e !== null) for (var r = 0; r < e.length; r += 3) {
						n = e[r];
						var i = e[r + 1];
						Ep(n, e[r + 2]), n = n.ownerDocument.documentElement, n !== null && n.animate({
							opacity: [0, 0],
							pointerEvents: ["none", "none"]
						}, {
							duration: 0,
							fill: "forwards",
							pseudoElement: "::view-transition-group(" + i + ")"
						});
					}
					e = t.containerInfo, e = e.nodeType === 9 ? e.documentElement : e.ownerDocument.documentElement, e !== null && e.style.viewTransitionName === "" && (e.style.viewTransitionName = "none", e.animate({
						opacity: [0, 0],
						pointerEvents: ["none", "none"]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition-group(root)"
					}), e.animate({
						width: [0, 0],
						height: [0, 0]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition"
					})), fu = !0;
				}
				Hl = null;
				break;
			case 5:
				Nu(t, e);
				break;
			case 4:
				r = lu, lu = !1, Nu(t, e), lu && (du = !0), lu = r;
				break;
			case 22:
				e.memoizedState === null && (n.memoizedState === null ? Nu(t, e) : Yl(e, !1));
				break;
			case 30:
				r = lu, i = Ul(), lu = !1, Nu(t, e), lu && (e.flags |= 4);
				var a = e.memoizedProps, o = e.stateNode;
				t = gi(a, o), o = gi(n.memoizedProps, o);
				var s = vi(a.default, a.update);
				s === "none" ? t = !1 : (a = n.memoizedState, n.memoizedState = null, n = e.child, Wl = 0, t = nu(e, n, t, o, s, a, !0), Wl !== (a === null ? 0 : a.length) && (e.flags |= 32)), e.flags & 4 && t ? (Nd(e, e.memoizedProps.onUpdate), Hl = i) : i !== null && (i.push.apply(i, Hl), Hl = i), lu = e.flags & 32 ? !0 : r;
				break;
			default: Nu(t, e);
		}
	}
	function Fu(e, t) {
		if (t.subtreeFlags & 8772) for (t = t.child; t !== null;) hu(e, t.alternate, t), t = t.sibling;
	}
	function Iu(e, t) {
		for (e = e.child; e !== null;) {
			var n = e, r = t;
			switch (n.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					Sl(4, n, n.return), Iu(n, r);
					break;
				case 1:
					El(n, n.return);
					var i = n.stateNode;
					typeof i.componentWillUnmount == "function" && wl(n, n.return, i), Iu(n, r);
					break;
				case 27: r & 2 && gm(n.stateNode, n.type, n.memoizedProps);
				case 5:
					El(n, n.return), n.tag !== 5 && n.tag !== 27 || kl(n), Iu(n, r);
					break;
				case 6:
					kl(n);
					break;
				case 26:
					El(n, n.return), i = n.stateNode, n.memoizedState !== null || i === null || G || i.parentNode.removeChild(i), Iu(n, r);
					break;
				case 22:
					n.memoizedState === null && Iu(n, r);
					break;
				case 30:
					El(n, n.return), Iu(n, r);
					break;
				case 7: El(n, n.return);
				default: Iu(n, r);
			}
			e = e.sibling;
		}
	}
	function Lu(e, t, n) {
		for (n = t.subtreeFlags & 8772 ? n : n & -2, t = t.child; t !== null;) {
			var r = t.alternate, i = e, a = t, o = a.flags, s = !!(n & 1);
			switch (a.tag) {
				case 0:
				case 11:
				case 15:
					Lu(i, a, n), xl(4, a);
					break;
				case 1:
					if (Lu(i, a, n), r = a, i = r.stateNode, typeof i.componentDidMount == "function") try {
						i.componentDidMount();
					} catch (e) {
						Z(r, r.return, e);
					}
					if (r = a, i = r.updateQueue, i !== null) {
						var c = r.stateNode;
						try {
							var l = i.shared.hiddenCallbacks;
							if (l !== null) for (i.shared.hiddenCallbacks = null, i = 0; i < l.length; i++) So(l[i], c);
						} catch (e) {
							Z(r, r.return, e);
						}
					}
					s && o & 64 && Cl(a), Tl(a, a.return);
					break;
				case 27: n & 2 && Rl(a);
				case 5:
					a.tag !== 5 && a.tag !== 27 || Ol(a), Lu(i, a, n), s && r === null && o & 4 && Ml(a), Tl(a, a.return);
					break;
				case 6:
					Ol(a);
					break;
				case 26:
					c = a.stateNode, a.memoizedState !== null || c === null || iu || Km(bm(c.ownerDocument), a.type, c), Lu(i, a, n), s && r === null && o & 4 && Ml(a), Tl(a, a.return);
					break;
				case 12:
					Lu(i, a, n);
					break;
				case 31:
					Lu(i, a, n), s && o & 4 && wu(i, a);
					break;
				case 13:
					Lu(i, a, n), s && o & 4 && Tu(i, a);
					break;
				case 22:
					a.memoizedState === null && Lu(i, a, n), Tl(a, a.return);
					break;
				case 30:
					Lu(i, a, n), Tl(a, a.return);
					break;
				case 7: Tl(a, a.return);
				default: Lu(i, a, n);
			}
			t = t.sibling;
		}
	}
	function Ru(e, t) {
		var n = null;
		e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), e = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (e = t.memoizedState.cachePool.pool), e !== n && (e != null && e.refCount++, n != null && ja(n));
	}
	function zu(e, t) {
		e = null, t.alternate !== null && (e = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== e && (t.refCount++, e != null && ja(e));
	}
	function Bu(e, t, n, r) {
		var i = (n & 335544064) === n;
		if (t.subtreeFlags & (i ? 10262 : 10256)) for (t = t.child; t !== null;) Vu(e, t, n, r), t = t.sibling;
		else i && tu(t);
	}
	function Vu(e, t, n, r) {
		var i = (n & 335544064) === n;
		i && t.alternate === null && t.return !== null && t.return.alternate !== null && eu(t);
		var a = t.flags;
		switch (t.tag) {
			case 0:
			case 11:
			case 15:
				Bu(e, t, n, r), a & 2048 && xl(9, t);
				break;
			case 1:
				Bu(e, t, n, r);
				break;
			case 3:
				Bu(e, t, n, r), i && fu && (e = e.containerInfo, e = e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, e.style.viewTransitionName === "root" && (e.style.viewTransitionName = ""), e = e.ownerDocument.documentElement, e !== null && e.style.viewTransitionName === "none" && (e.style.viewTransitionName = "")), a & 2048 && (a = null, t.alternate !== null && (a = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== a && (t.refCount++, a != null && ja(a)));
				break;
			case 12:
				if (a & 2048) {
					Bu(e, t, n, r), a = t.stateNode;
					try {
						var o = t.memoizedProps, s = o.id, c = o.onPostCommit;
						typeof c == "function" && c(s, t.alternate === null ? "mount" : "update", a.passiveEffectDuration, -0);
					} catch (e) {
						Z(t, t.return, e);
					}
				} else Bu(e, t, n, r);
				break;
			case 31:
			case 13:
				Bu(e, t, n, r);
				break;
			case 23: break;
			case 22:
				o = t.stateNode, s = t.alternate, t.memoizedState === null ? (i && s !== null && s.memoizedState !== null && eu(t), o._visibility & 2 ? Bu(e, t, n, r) : (o._visibility |= 2, Hu(e, t, n, r, !!(t.subtreeFlags & 10256) || !1))) : (i && s !== null && s.memoizedState === null && eu(s), o._visibility & 2 ? Bu(e, t, n, r) : Uu(e, t)), a & 2048 && Ru(s, t);
				break;
			case 24:
				Bu(e, t, n, r), a & 2048 && zu(t.alternate, t);
				break;
			case 30:
				i && (a = t.alternate, a !== null && (ql(a.child, !0), ql(t.child, !0))), Bu(e, t, n, r);
				break;
			default: Bu(e, t, n, r);
		}
	}
	function Hu(e, t, n, r, i) {
		for (i &&= !!(t.subtreeFlags & 10256) || !1, t = t.child; t !== null;) {
			var a = e, o = t, s = n, c = r, l = o.flags;
			switch (o.tag) {
				case 0:
				case 11:
				case 15:
					Hu(a, o, s, c, i), xl(8, o);
					break;
				case 23: break;
				case 22:
					var u = o.stateNode;
					o.memoizedState === null ? (u._visibility |= 2, Hu(a, o, s, c, i)) : u._visibility & 2 ? Hu(a, o, s, c, i) : Uu(a, o), i && l & 2048 && Ru(o.alternate, o);
					break;
				case 24:
					Hu(a, o, s, c, i), i && l & 2048 && zu(o.alternate, o);
					break;
				default: Hu(a, o, s, c, i);
			}
			t = t.sibling;
		}
	}
	function Uu(e, t) {
		if (t.subtreeFlags & 10256) for (t = t.child; t !== null;) {
			var n = e, r = t, i = r.flags;
			switch (r.tag) {
				case 22:
					Uu(n, r), i & 2048 && Ru(r.alternate, r);
					break;
				case 24:
					Uu(n, r), i & 2048 && zu(r.alternate, r);
					break;
				default: Uu(n, r);
			}
			t = t.sibling;
		}
	}
	var Wu = 8192;
	function Gu(e, t, n) {
		if (e.subtreeFlags & Wu) for (e = e.child; e !== null;) Ku(e, t, n), e = e.sibling;
	}
	function Ku(e, t, n) {
		switch (e.tag) {
			case 26:
				Gu(e, t, n), e.flags & Wu && (e.memoizedState === null ? (e = e.stateNode, (t & 335544128) === t && Zm(n, e)) : Qm(n, ku, e.memoizedState, e.memoizedProps));
				break;
			case 5:
				Gu(e, t, n), e.flags & Wu && (e = e.stateNode, (t & 335544128) === t && Zm(n, e));
				break;
			case 3:
			case 4:
				var r = ku;
				ku = bm(e.stateNode.containerInfo), Gu(e, t, n), ku = r;
				break;
			case 22:
				e.memoizedState === null && (r = e.alternate, r !== null && r.memoizedState !== null ? (r = Wu, Wu = 16777216, Gu(e, t, n), Wu = r) : Gu(e, t, n));
				break;
			case 30:
				if ((e.flags & Wu) !== 0 && (r = e.memoizedProps.name, r != null && r !== "auto")) {
					var i = e.stateNode;
					i.paired = null, Bl === null && (Bl = /* @__PURE__ */ new Map()), Bl.set(r, i);
				}
				Gu(e, t, n);
				break;
			default: Gu(e, t, n);
		}
	}
	function qu(e) {
		var t = e.alternate;
		if (t !== null && (e = t.child, e !== null)) {
			t.child = null;
			do
				t = e.sibling, e.sibling = null, e = t;
			while (e !== null);
		}
	}
	function Ju(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				cu = r, Zu(r, e);
			}
			qu(e);
		}
		if (e.subtreeFlags & 10256) for (e = e.child; e !== null;) Yu(e), e = e.sibling;
	}
	function Yu(e) {
		switch (e.tag) {
			case 0:
			case 11:
			case 15:
				Ju(e), e.flags & 2048 && Sl(9, e, e.return);
				break;
			case 3:
			case 12:
				Ju(e);
				break;
			case 22:
				var t = e.stateNode;
				e.memoizedState !== null && t._visibility & 2 && (e.return === null || e.return.tag !== 13) ? (t._visibility &= -3, Xu(e)) : Ju(e);
				break;
			default: Ju(e);
		}
	}
	function Xu(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				cu = r, Zu(r, e);
			}
			qu(e);
		}
		for (e = e.child; e !== null;) {
			switch (t = e, t.tag) {
				case 0:
				case 11:
				case 15:
					Sl(8, t, t.return), Xu(t);
					break;
				case 22:
					n = t.stateNode, n._visibility & 2 && (n._visibility &= -3, Xu(t));
					break;
				default: Xu(t);
			}
			e = e.sibling;
		}
	}
	function Zu(e, t) {
		for (; cu !== null;) {
			var n = cu;
			switch (n.tag) {
				case 0:
				case 11:
				case 15:
					Sl(8, n, t);
					break;
				case 23:
				case 22:
					if (n.memoizedState !== null && n.memoizedState.cachePool !== null) {
						var r = n.memoizedState.cachePool.pool;
						r != null && r.refCount++;
					}
					break;
				case 24: ja(n.memoizedState.cache);
			}
			if (r = n.child, r !== null) r.return = n, cu = r;
			else for (n = e; cu !== null;) {
				r = cu;
				var i = r.sibling, a = r.return;
				if (yu(r), r === n) {
					cu = null;
					break;
				}
				if (i !== null) {
					i.return = a, cu = i;
					break;
				}
				cu = a;
			}
		}
	}
	var Qu = {
		getCacheForType: function(e) {
			var t = Ca(ka), n = t.data.get(e);
			return n === void 0 && (n = e(), t.data.set(e, n)), n;
		},
		cacheSignal: function() {
			return Ca(ka).controller.signal;
		}
	}, $u = typeof WeakMap == "function" ? WeakMap : Map, K = 0, q = null, J = null, Y = 0, X = 0, ed = null, td = !1, nd = !1, rd = !1, id = 0, ad = 0, od = 0, sd = 0, cd = 0, ld = 0, ud = 0, dd = null, fd = null, pd = !1, md = 0, hd = 0, gd = 1e400, _d = null, vd = null, yd = 0, bd = null, xd = null, Sd = 0, Cd = 0, wd = null, Td = null, Ed = null, Dd = null, Od = null, kd = 0, Ad = null;
	function jd() {
		return K & 2 && Y !== 0 ? Y & -Y : I.T === null ? vt() : Pf();
	}
	function Md() {
		if (ld === 0) {
			if (!(Y & 536870912) || H) {
				var e = nt;
				nt <<= 1, !(nt & 3932160) && (nt = 262144), ld = e;
			} else ld = 536870912;
		}
		return e = ko.current, e !== null && (e.flags |= 32), ld;
	}
	function Nd(e, t) {
		if (t != null) {
			var n = e.stateNode, r = n.ref;
			r === null && (r = n.ref = Pp(gi(e.memoizedProps, n))), Dd === null && (Dd = []), Dd.push(t.bind(null, r));
		}
	}
	function Pd(e, t, n) {
		(e === q && (X === 2 || X === 9) || e.cancelPendingCommit !== null) && (Vd(e, 0), Rd(e, Y, ld, !1)), dt(e, n), K & 2 && e === q || (e === q && (!(K & 2) && (sd |= n), ad === 4 && Rd(e, Y, ld, !1)), Ef(e));
	}
	function Fd(e, t, n) {
		if (K & 6) throw Error(i(327));
		var r = !n && !(t & 127) && (t & e.expiredLanes) === 0 || ot(e, t), a = r ? Yd(e, t) : qd(e, t, !0), o = r;
		do {
			if (a === 0) {
				nd && !r && Rd(e, t, 0, !1);
				break;
			}
			if (n = e.current.alternate, o && !Ld(n)) a = qd(e, t, !1), o = !1;
			else {
				if (a === 2) {
					if (o = t, e.errorRecoveryDisabledLanes & o) var s = 0;
					else s = e.pendingLanes & -536870913, s = s === 0 ? s & 536870912 ? 536870912 : 0 : s;
					if (s !== 0) {
						t = s;
						e: {
							var c = e;
							a = dd;
							var l = c.current.memoizedState.isDehydrated;
							if (l && (Vd(c, s).flags |= 256), s = qd(c, s, !1), s !== 2 && s !== 6) {
								if (rd && !l) {
									c.errorRecoveryDisabledLanes |= o, sd |= o, a = 4;
									break e;
								}
								o = fd, fd = a, o !== null && (fd === null ? fd = o : fd.push.apply(fd, o));
							}
							a = s;
						}
						if (o = !1, a !== 2) continue;
					}
				}
				if (a === 1) {
					Vd(e, 0), Rd(e, t, 0, !0);
					break;
				}
				e: {
					switch (r = e, o = a, o) {
						case 0:
						case 1: throw Error(i(345));
						case 4: if ((t & 4194048) !== t && (t & 62914560) !== t) break;
						case 6:
							Rd(r, t, ld, !td);
							break e;
						case 2:
							fd = null;
							break;
						case 3:
						case 5: break;
						default: throw Error(i(329));
					}
					if ((t & 62914560) === t && (a = md + 300 - ze(), 10 < a)) {
						if (Rd(r, t, ld, !td), at(r, 0, !0) !== 0) break e;
						Sd = t, r.timeoutHandle = gp(Id.bind(null, r, n, fd, _d, pd, t, ld, sd, ud, td, o, "Throttled", -0, 0), a);
						break e;
					}
					Id(r, n, fd, _d, pd, t, ld, sd, ud, td, o, null, -0, 0);
				}
				break;
			}
		} while (1);
		Ef(e);
	}
	function Id(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
		e.timeoutHandle = -1;
		var m = t.subtreeFlags, h = (a & 335544064) === a;
		d = null, (h || m & 8192 || (m & 16785408) == 16785408) && (d = {
			stylesheets: null,
			count: 0,
			imgCount: 0,
			imgBytes: 0,
			suspenseyImages: [],
			waitingForImages: !0,
			waitingForViewTransition: !1,
			unsuspend: _n
		}, Bl = null, Ku(t, a, d), h && (m = d, h = e.containerInfo, h = (h.nodeType === 9 ? h : h.ownerDocument).__reactViewTransition, h != null && (m.count++, m.waitingForViewTransition = !0, m = nh.bind(m), h.finished.then(m, m))), m = (a & 62914560) === a ? md - ze() : (a & 4194048) === a ? hd - ze() : 0, m = eh(d, m), m !== null) ? (Sd = a, e.cancelPendingCommit = m(nf.bind(null, e, t, a, n, r, i, o, s, c, l, u, d, null, f, p)), Rd(e, a, o, !l)) : nf(e, t, a, n, r, i, o, s, c, l, u, d);
	}
	function Ld(e) {
		for (var t = e;;) {
			var n = t.tag;
			if ((n === 0 || n === 11 || n === 15) && t.flags & 16384 && (n = t.updateQueue, n !== null && (n = n.stores, n !== null))) for (var r = 0; r < n.length; r++) {
				var i = n[r], a = i.getSnapshot;
				i = i.value;
				try {
					if (!Br(a(), i)) return !1;
				} catch {
					return !1;
				}
			}
			if (n = t.child, t.subtreeFlags & 16384 && n !== null) n.return = t, t = n;
			else {
				if (t === e) break;
				for (; t.sibling === null;) {
					if (t.return === null || t.return === e) return !0;
					t = t.return;
				}
				t.sibling.return = t.return, t = t.sibling;
			}
		}
		return !0;
	}
	function Rd(e, t, n, r) {
		t = st(e, t), t &= ~cd, t &= ~sd, e.suspendedLanes |= t, e.pingedLanes &= ~t, r && (e.warmLanes |= t), r = e.expirationTimes;
		for (var i = t; 0 < i;) {
			var a = 31 - Ze(i), o = 1 << a;
			r[a] = -1, i &= ~o;
		}
		n !== 0 && pt(e, n, t);
	}
	function zd() {
		return K & 6 ? !0 : (Df(0, !1), !1);
	}
	function Bd() {
		if (J !== null) {
			if (X === 0) var e = J.return;
			else e = J, ha = ma = null, rs(e), ro = null, io = 0, e = J;
			for (; e !== null;) bl(e.alternate, e), e = e.return;
			J = null;
		}
	}
	function Vd(e, t) {
		var n = e.timeoutHandle;
		return n !== -1 && (e.timeoutHandle = -1, _p(n)), n = e.cancelPendingCommit, n !== null && (e.cancelPendingCommit = null, n()), Sd = 0, Bd(), q = e, J = n = Ni(e.current, null), Y = t, X = 0, ed = null, td = !1, nd = ot(e, t), rd = !1, ud = ld = cd = sd = od = ad = 0, fd = dd = null, pd = !1, id = st(e, t), Ci(), n;
	}
	function Hd(e, t) {
		U = null, I.H = pc, t === qa || t === Ya ? (t = to(), X = 3) : t === Ja ? (t = to(), X = 4) : X = t === jc ? 8 : typeof t == "object" && t && typeof t.then == "function" ? 6 : 1, ed = t, J === null && (ad = 1, Tc(e, Vi(t, e.current)));
	}
	function Ud() {
		var e = ko.current;
		return e === null ? !0 : (Y & 4194048) === Y ? Ao === null : (Y & 62914560) === Y || Y & 536870912 ? e === Ao : !1;
	}
	function Wd() {
		var e = I.H;
		return I.H = pc, e === null ? pc : e;
	}
	function Gd() {
		var e = I.A;
		return I.A = Qu, e;
	}
	function Kd() {
		ad = 4, td || (Y & 4194048) !== Y && ko.current !== null || (nd = !0), !(od & 0x7ffffff) && !(sd & 0x7ffffff) || q === null || Rd(q, Y, ld, !1);
	}
	function qd(e, t, n) {
		var r = K;
		K |= 2;
		var i = Wd(), a = Gd();
		(q !== e || Y !== t) && (_d = null, Vd(e, t)), t = !1;
		var o = ad;
		e: do
			try {
				if (X !== 0 && J !== null) {
					var s = J, c = ed;
					switch (X) {
						case 8:
							Bd(), o = 6;
							break e;
						case 3:
						case 2:
						case 9:
						case 6:
							ko.current === null && (t = !0);
							var l = X;
							if (X = 0, ed = null, $d(e, s, c, l), n && nd) {
								o = 0;
								break e;
							}
							break;
						default: l = X, X = 0, ed = null, $d(e, s, c, l);
					}
				}
				Jd(), o = ad;
				break;
			} catch (t) {
				Hd(e, t);
			}
		while (1);
		return t && e.shellSuspendCounter++, ha = ma = null, K = r, I.H = i, I.A = a, J === null && (q = null, Y = 0, Ci()), o;
	}
	function Jd() {
		for (; J !== null;) Zd(J);
	}
	function Yd(e, t) {
		var n = K;
		K |= 2;
		var r = Wd(), a = Gd();
		q !== e || Y !== t ? (_d = null, gd = ze() + 500, Vd(e, t)) : nd = ot(e, t);
		e: do
			try {
				if (X !== 0 && J !== null) {
					t = J;
					var o = ed;
					t: switch (X) {
						case 1:
							X = 0, ed = null, $d(e, t, o, 1);
							break;
						case 2:
						case 9:
							if (Za(o)) {
								X = 0, ed = null, Qd(t);
								break;
							}
							t = function() {
								X !== 2 && X !== 9 || q !== e || (X = 7), Ef(e);
							}, o.then(t, t);
							break e;
						case 3:
							X = 7;
							break e;
						case 4:
							X = 5;
							break e;
						case 7:
							Za(o) ? (X = 0, ed = null, Qd(t)) : (X = 0, ed = null, $d(e, t, o, 7));
							break;
						case 5:
							var s = null;
							switch (J.tag) {
								case 26: s = J.memoizedState;
								case 5:
								case 27:
									var c = J;
									if (s ? Ym(s) : c.stateNode.complete) {
										X = 0, ed = null;
										var l = c.sibling;
										if (l !== null) J = l;
										else {
											var u = c.return;
											u === null ? J = null : (J = u, ef(u));
										}
										break t;
									}
							}
							X = 0, ed = null, $d(e, t, o, 5);
							break;
						case 6:
							X = 0, ed = null, $d(e, t, o, 6);
							break;
						case 8:
							Bd(), ad = 6;
							break e;
						default: throw Error(i(462));
					}
				}
				Xd();
				break;
			} catch (t) {
				Hd(e, t);
			}
		while (1);
		return ha = ma = null, I.H = r, I.A = a, K = n, J === null ? (q = null, Y = 0, Ci(), ad) : 0;
	}
	function Xd() {
		for (; J !== null && !Le();) Zd(J);
	}
	function Zd(e) {
		var t = dl(e.alternate, e, id);
		e.memoizedProps = e.pendingProps, t === null ? ef(e) : J = t;
	}
	function Qd(e) {
		var t = e, n = t.alternate;
		switch (t.tag) {
			case 15:
			case 0:
				t = Gc(n, t, t.pendingProps, t.type, void 0, Y);
				break;
			case 11:
				t = Gc(n, t, t.pendingProps, t.type.render, t.ref, Y);
				break;
			case 5:
				rs(t);
				var r = t;
				r === na && (H ? (ca(r), r.tag === 5 && r.stateNode != null && (V = r.stateNode)) : (ca(r), H = !0));
			default: bl(n, t), t = J = Pi(t, id), t = dl(n, t, id);
		}
		e.memoizedProps = e.pendingProps, t === null ? ef(e) : J = t;
	}
	function $d(e, t, n, r) {
		ha = ma = null, rs(t), ro = null, io = 0;
		var i = t.return;
		try {
			if (Ac(e, i, t, n, Y)) {
				ad = 1, Tc(e, Vi(n, e.current)), J = null;
				return;
			}
		} catch (t) {
			if (i !== null) throw J = i, t;
			ad = 1, Tc(e, Vi(n, e.current)), J = null;
			return;
		}
		t.flags & 32768 ? (H || r === 1 ? e = !0 : nd || Y & 536870912 ? e = !1 : (td = e = !0, (r === 2 || r === 9 || r === 3 || r === 6) && (r = ko.current, r !== null && r.tag === 13 && (r.flags |= 16384))), tf(t, e)) : ef(t);
	}
	function ef(e) {
		var t = e;
		do {
			if (t.flags & 32768) {
				tf(t, td);
				return;
			}
			e = t.return;
			var n = vl(t.alternate, t, id);
			if (n !== null) {
				J = n;
				return;
			}
			if (t = t.sibling, t !== null) {
				J = t;
				return;
			}
			J = t = e;
		} while (t !== null);
		ad === 0 && (ad = 5);
	}
	function tf(e, t) {
		do {
			var n = yl(e.alternate, e);
			if (n !== null) {
				n.flags &= 32767, J = n;
				return;
			}
			if (n = e.return, n !== null && (n.flags |= 32768, n.subtreeFlags = 0, n.deletions = null), !t && (e = e.sibling, e !== null)) {
				J = e;
				return;
			}
			J = e = n;
		} while (e !== null);
		ad = 6, J = null;
	}
	function nf(e, t, n, r, a, o, s, c, l, u, d, f) {
		e.cancelPendingCommit = null;
		do
			df();
		while (yd !== 0);
		if (K & 6) throw Error(i(327));
		if (t !== null) {
			if (t === e.current) throw Error(i(177));
			e === q && (J = q = null, Y = 0), xd = t, bd = e, Sd = n, wd = a, Td = r, rf(e, t, n, s, c, l, f);
		}
	}
	function rf(e, t, n, r, i, a, o) {
		var s = t.lanes | t.childLanes;
		if (Cd = s, s |= Si, ft(e, n, s, r, i, a), Dd = null, (n & 335544064) === n ? (Od = Pa(e), r = 10262) : (Od = null, r = 10256), (t.subtreeFlags & r) !== 0 || (t.flags & r) !== 0 ? (e.callbackNode = null, e.callbackPriority = 0, yf(Ue, function() {
			return ff(), null;
		})) : (e.callbackNode = null, e.callbackPriority = 0), zl = !1, r = !!(t.flags & 13878), t.subtreeFlags & 13878 || r) {
			r = I.T, I.T = null, i = L.p, L.p = 2, a = K, K |= 4;
			try {
				pu(e, t, n);
			} finally {
				K = a, L.p = i, I.T = r;
			}
		}
		yd = 1, zl ? Ed = Mp(o, e.containerInfo, Od, sf, cf, of, lf, ff, af, null, null) : (sf(), cf(), lf());
	}
	function af(e) {
		yd !== 0 && (0, bd.onRecoverableError)(e, { componentStack: null });
	}
	function of() {
		yd === 3 && (yd = 0, Pu(xd, bd), yd = 4);
	}
	function sf() {
		if (yd === 1) {
			yd = 0;
			var e = bd, t = xd, n = Sd, r = !!(t.flags & 13878);
			if (t.subtreeFlags & 13878 || r) {
				r = I.T, I.T = null;
				var i = L.p;
				L.p = 2;
				var a = K;
				K |= 4;
				try {
					uu = du = !1, Au(t, e, n), n = cp;
					var o = Kr(e.containerInfo), s = n.focusedElem, c = n.selectionRange;
					if (o !== s && s && s.ownerDocument && Gr(s.ownerDocument.documentElement, s)) {
						if (c !== null && qr(s)) {
							var l = c.start, u = c.end;
							if (u === void 0 && (u = l), "selectionStart" in s) s.selectionStart = l, s.selectionEnd = Math.min(u, s.value.length);
							else {
								var d = s.ownerDocument || document, f = d && d.defaultView || window;
								if (f.getSelection) {
									var p = f.getSelection(), m = s.textContent.length, h = Math.min(c.start, m), g = c.end === void 0 ? h : Math.min(c.end, m);
									!p.extend && h > g && (o = g, g = h, h = o);
									var _ = Wr(s, h), v = Wr(s, g);
									if (_ && v && (p.rangeCount !== 1 || p.anchorNode !== _.node || p.anchorOffset !== _.offset || p.focusNode !== v.node || p.focusOffset !== v.offset)) {
										var y = d.createRange();
										y.setStart(_.node, _.offset), p.removeAllRanges(), h > g ? (p.addRange(y), p.extend(v.node, v.offset)) : (y.setEnd(v.node, v.offset), p.addRange(y));
									}
								}
							}
						}
						for (d = [], p = s; p = p.parentNode;) p.nodeType === 1 && d.push({
							element: p,
							left: p.scrollLeft,
							top: p.scrollTop
						});
						for (typeof s.focus == "function" && s.focus(), s = 0; s < d.length; s++) {
							var b = d[s];
							b.element.scrollLeft = b.left, b.element.scrollTop = b.top;
						}
					}
					gh = !!sp, cp = sp = null;
				} finally {
					K = a, L.p = i, I.T = r;
				}
			}
			e.current = t, yd = 2;
		}
	}
	function cf() {
		if (yd === 2) {
			yd = 0;
			var e = bd, t = xd, n = !!(t.flags & 8772);
			if (t.subtreeFlags & 8772 || n) {
				n = I.T, I.T = null;
				var r = L.p;
				L.p = 2;
				var i = K;
				K |= 4;
				try {
					hu(e, t.alternate, t);
				} finally {
					K = i, L.p = r, I.T = n;
				}
			}
			yd = 3;
		}
	}
	function lf() {
		if (yd === 4 || yd === 3) {
			yd = 0;
			var e = Ed;
			Ed = null, Re();
			var t = bd, n = xd, r = Sd, i = Td, a = (r & 335544064) === r ? 10262 : 10256;
			if ((n.subtreeFlags & a) !== 0 || (n.flags & a) !== 0 ? yd = 5 : (yd = 0, xd = bd = null, uf(t, t.pendingLanes)), a = t.pendingLanes, a === 0 && (vd = null), _t(r), n = n.stateNode, Ye && typeof Ye.onCommitFiberRoot == "function") try {
				Ye.onCommitFiberRoot(Je, n, void 0, (n.current.flags & 128) == 128);
			} catch {}
			if (i !== null) {
				n = I.T, a = L.p, L.p = 2, I.T = null;
				try {
					for (var o = t.onRecoverableError, s = 0; s < i.length; s++) {
						var c = i[s];
						o(c.value, { componentStack: c.stack });
					}
				} finally {
					I.T = n, L.p = a;
				}
			}
			if (i = Dd, o = Od, Od = null, i !== null && (Dd = null, o === null && (o = []), e !== null)) for (c = 0; c < i.length; c++) n = (0, i[c])(o), n !== void 0 && e.finished.finally(n);
			Sd & 3 && df(), Ef(t), a = t.pendingLanes, r & 261930 && a & 42 ? t === Ad ? kd++ : (kd = 0, Ad = t) : (kd = 0, Ad = null), Df(0, !1);
		}
	}
	function uf(e, t) {
		(e.pooledCacheLanes &= t) === 0 && (t = e.pooledCache, t != null && (e.pooledCache = null, ja(t)));
	}
	function df() {
		return Ed !== null && (Ed.skipTransition(), Ed = null), sf(), cf(), lf(), ff();
	}
	function ff() {
		if (yd !== 5) return !1;
		var e = bd, t = Cd;
		Cd = 0;
		var n = _t(Sd), r = I.T, a = L.p;
		try {
			L.p = 32 > n ? 32 : n, I.T = null, n = wd, wd = null;
			var o = bd, s = Sd;
			if (yd = 0, xd = bd = null, Sd = 0, K & 6) throw Error(i(331));
			var c = K;
			if (K |= 4, Yu(o.current), Vu(o, o.current, s, n), K = c, Df(0, !1), Ye && typeof Ye.onPostCommitFiberRoot == "function") try {
				Ye.onPostCommitFiberRoot(Je, o);
			} catch {}
			return !0;
		} finally {
			L.p = a, I.T = r, uf(e, t);
		}
	}
	function pf(e, t, n) {
		t = Vi(n, t), t = Dc(e.stateNode, t, 2), e = go(e, t, 2), e !== null && (dt(e, 2), Ef(e));
	}
	function Z(e, t, n) {
		if (e.tag === 3) pf(e, e, n);
		else for (; t !== null;) {
			if (t.tag === 3) {
				pf(t, e, n);
				break;
			}
			if (t.tag === 1) {
				var r = t.stateNode;
				if (typeof t.type.getDerivedStateFromError == "function" || typeof r.componentDidCatch == "function" && (vd === null || !vd.has(r))) {
					e = Vi(n, e), n = Oc(2), r = go(t, n, 2), r !== null && (kc(n, r, t, e), dt(r, 2), Ef(r));
					break;
				}
			}
			t = t.return;
		}
	}
	function mf(e, t, n) {
		var r = e.pingCache;
		if (r === null) {
			r = e.pingCache = new $u();
			var i = /* @__PURE__ */ new Set();
			r.set(t, i);
		} else i = r.get(t), i === void 0 && (i = /* @__PURE__ */ new Set(), r.set(t, i));
		i.has(n) || (rd = !0, i.add(n), e = hf.bind(null, e, t, n), t.then(e, e));
	}
	function hf(e, t, n) {
		var r = e.pingCache;
		r !== null && r.delete(t), e.pingedLanes |= e.suspendedLanes & n, e.warmLanes &= ~n, q === e && (Y & n) === n && (ad === 4 || ad === 3 && (Y & 62914560) === Y && 300 > ze() - md ? K & 2 ? cd |= n : Vd(e, 0) : cd |= n, ud === Y && (ud = 0)), Ef(e);
	}
	function gf(e, t) {
		t === 0 && (t = lt()), e = Ei(e, t), e !== null && (dt(e, t), Ef(e));
	}
	function _f(e) {
		var t = e.memoizedState, n = 0;
		t !== null && (n = t.retryLane), gf(e, n);
	}
	function vf(e, t) {
		var n = 0;
		switch (e.tag) {
			case 31:
			case 13:
				var r = e.stateNode, a = e.memoizedState;
				a !== null && (n = a.retryLane);
				break;
			case 19:
				r = e.stateNode;
				break;
			case 22:
				r = e.stateNode._retryCache;
				break;
			default: throw Error(i(314));
		}
		r !== null && r.delete(t), gf(e, n);
	}
	function yf(e, t) {
		return Fe(e, t);
	}
	var bf = null, xf = null, Sf = !1, Cf = !1, wf = !1, Tf = 0;
	function Ef(e) {
		e !== xf && e.next === null && (xf === null ? bf = xf = e : xf = xf.next = e), Cf = !0, Sf || (Sf = !0, Nf());
	}
	function Df(e, t) {
		if (!wf && Cf) {
			wf = !0;
			do
				for (var n = !1, r = bf; r !== null;) {
					if (!t) {
						if (e !== 0) {
							var i = r.pendingLanes;
							if (i === 0) var a = 0;
							else {
								var o = r.suspendedLanes, s = r.pingedLanes;
								a = (1 << 31 - Ze(42 | e) + 1) - 1, a &= i & ~(o & ~s), a = a & 0xc000095 ? a & 0xc000095 | 1 : a ? a | 2 : 0;
							}
							a !== 0 && (n = !0, Mf(r, a));
						} else a = Y, a = at(r, r === q ? a : 0, r.cancelPendingCommit !== null || r.timeoutHandle !== -1), !(a & 3) || ot(r, a) || (n = !0, Mf(r, a));
					}
					r = r.next;
				}
			while (n);
			wf = !1;
		}
	}
	function Of() {
		kf();
	}
	function kf() {
		Cf = Sf = !1;
		var e = 0;
		Tf !== 0 && hp() && (e = Tf);
		for (var t = ze(), n = null, r = bf; r !== null;) {
			var i = r.next, a = Af(r, t);
			a === 0 ? (r.next = null, n === null ? bf = i : n.next = i, i === null && (xf = n)) : (n = r, (e !== 0 || a & 3) && (Cf = !0)), r = i;
		}
		yd !== 0 && yd !== 5 || Df(e, !1), Tf !== 0 && (Tf = 0);
	}
	function Af(e, t) {
		for (var n = e.suspendedLanes, r = e.pingedLanes, i = e.expirationTimes, a = e.pendingLanes & -62914561; 0 < a;) {
			var o = 31 - Ze(a), s = 1 << o, c = i[o];
			c === -1 ? ((s & n) === 0 || (s & r) !== 0) && (i[o] = ct(s, t)) : c <= t && (e.expiredLanes |= s), a &= ~s;
		}
		if (t = q, n = Y, n = at(e, e === t ? n : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r = e.callbackNode, n === 0 || e === t && (X === 2 || X === 9) || e.cancelPendingCommit !== null) return r !== null && r !== null && Ie(r), e.callbackNode = null, e.callbackPriority = 0;
		if (!(n & 3) || ot(e, n)) {
			if (t = n & -n, t === e.callbackPriority) return t;
			switch (r !== null && Ie(r), _t(n)) {
				case 2:
				case 8:
					n = He;
					break;
				case 32:
					n = Ue;
					break;
				case 268435456:
					n = Ge;
					break;
				default: n = Ue;
			}
			return r = jf.bind(null, e), n = Fe(n, r), e.callbackPriority = t, e.callbackNode = n, t;
		}
		return r !== null && r !== null && Ie(r), e.callbackPriority = 2, e.callbackNode = null, 2;
	}
	function jf(e, t) {
		if (yd !== 0 && yd !== 5) return e.callbackNode = null, e.callbackPriority = 0, null;
		var n = e.callbackNode;
		if (df() && e.callbackNode !== n) return null;
		var r = Y;
		return r = at(e, e === q ? r : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r === 0 ? null : (Fd(e, r, t), Af(e, ze()), e.callbackNode != null && e.callbackNode === n ? jf.bind(null, e) : null);
	}
	function Mf(e, t) {
		if (df()) return null;
		Fd(e, t, !0);
	}
	function Nf() {
		bp(function() {
			K & 6 ? Fe(Ve, Of) : kf();
		});
	}
	function Pf() {
		if (Tf === 0) {
			var e = La;
			e === 0 && (e = tt, tt <<= 1, !(tt & 261888) && (tt = 256)), Tf = e;
		}
		return Tf;
	}
	function Ff(e) {
		return e == null || typeof e == "symbol" || typeof e == "boolean" ? null : typeof e == "function" ? e : gn(e);
	}
	function If(e, t, n, r, i) {
		if (t === "submit" && n && n.stateNode === i) {
			var a = Ff((i[St] || null).action), o = r.submitter;
			o && (t = (t = o[St] || null) ? Ff(t.formAction) : o.getAttribute("formAction"), t !== null && (a = t, o = null));
			var s = new Rn("action", "action", null, r, i);
			e.push({
				event: s,
				listeners: [{
					instance: null,
					listener: function() {
						if (r.defaultPrevented) {
							if (Tf !== 0) {
								var e = new FormData(i, o);
								$s(n, {
									pending: !0,
									data: e,
									method: i.method,
									action: a
								}, null, e);
							}
						} else typeof a == "function" && (s.preventDefault(), e = new FormData(i, o), $s(n, {
							pending: !0,
							data: e,
							method: i.method,
							action: a
						}, a, e));
					},
					currentTarget: i
				}]
			});
		}
	}
	for (var Lf = 0; Lf < pi.length; Lf++) {
		var Rf = pi[Lf];
		mi(Rf.toLowerCase(), "on" + (Rf[0].toUpperCase() + Rf.slice(1)));
	}
	mi(ai, "onAnimationEnd"), mi(oi, "onAnimationIteration"), mi(si, "onAnimationStart"), mi("dblclick", "onDoubleClick"), mi("focusin", "onFocus"), mi("focusout", "onBlur"), mi(ci, "onTransitionRun"), mi(li, "onTransitionStart"), mi(ui, "onTransitionCancel"), mi(di, "onTransitionEnd"), Bt("onMouseEnter", ["mouseout", "mouseover"]), Bt("onMouseLeave", ["mouseout", "mouseover"]), Bt("onPointerEnter", ["pointerout", "pointerover"]), Bt("onPointerLeave", ["pointerout", "pointerover"]), zt("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), zt("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), zt("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]), zt("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), zt("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), zt("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var zf = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), Bf = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(zf));
	function Vf(e, t) {
		t = !!(t & 4);
		for (var n = 0; n < e.length; n++) {
			var r = e[n], i = r.event;
			r = r.listeners;
			e: {
				var a = void 0;
				if (t) for (var o = r.length - 1; 0 <= o; o--) {
					var s = r[o], c = s.instance, l = s.currentTarget;
					if (s = s.listener, c !== a && i.isPropagationStopped()) break e;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						yi(e);
					}
					i.currentTarget = null, a = c;
				}
				else for (o = 0; o < r.length; o++) {
					if (s = r[o], c = s.instance, l = s.currentTarget, s = s.listener, c !== a && i.isPropagationStopped()) break e;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						yi(e);
					}
					i.currentTarget = null, a = c;
				}
			}
		}
	}
	function Q(e, t) {
		var n = t[wt];
		n === void 0 && (n = t[wt] = /* @__PURE__ */ new Set());
		var r = e + "__bubble";
		n.has(r) || (Gf(t, e, 2, !1), n.add(r));
	}
	function Hf(e, t, n) {
		var r = 0;
		t && (r |= 4), Gf(n, e, r, t);
	}
	var Uf = "_reactListening" + Math.random().toString(36).slice(2);
	function Wf(e) {
		if (!e[Uf]) {
			e[Uf] = !0, Lt.forEach(function(t) {
				t !== "selectionchange" && (Bf.has(t) || Hf(t, !1, e), Hf(t, !0, e));
			});
			var t = e.nodeType === 9 ? e : e.ownerDocument;
			t === null || t[Uf] || (t[Uf] = !0, Hf("selectionchange", !1, t));
		}
	}
	function Gf(e, t, n, r) {
		switch (Ch(t)) {
			case 2:
				var i = _h;
				break;
			case 8:
				i = vh;
				break;
			default: i = yh;
		}
		n = i.bind(null, t, n, e), i = void 0, !Dn || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (i = !0), r ? i === void 0 ? e.addEventListener(t, n, !0) : e.addEventListener(t, n, {
			capture: !0,
			passive: i
		}) : i === void 0 ? e.addEventListener(t, n, !1) : e.addEventListener(t, n, { passive: i });
	}
	function Kf(e, t, n, r, i) {
		var a = r;
		if (!(t & 1) && !(t & 2) && r !== null) e: for (;;) {
			if (r === null) return;
			var s = r.tag;
			if (s === 3 || s === 4) {
				var c = r.stateNode.containerInfo;
				if (c === i) break;
				if (s === 4) for (s = r.return; s !== null;) {
					var l = s.tag;
					if ((l === 3 || l === 4) && s.stateNode.containerInfo === i) return;
					s = s.return;
				}
				for (; c !== null;) {
					if (s = jt(c), s === null) return;
					if (l = s.tag, l === 5 || l === 6 || l === 26 || l === 27) {
						r = a = s;
						continue e;
					}
					c = c.parentNode;
				}
			}
			r = r.return;
		}
		wn(function() {
			var r = a, i = yn(n), s = [];
			e: {
				var c = fi.get(e);
				if (c !== void 0) {
					var l = Rn, u = e;
					switch (e) {
						case "keypress": if (Nn(n) === 0) break e;
						case "keydown":
						case "keyup":
							l = nr;
							break;
						case "focusin":
							u = "focus", l = qn;
							break;
						case "focusout":
							u = "blur", l = qn;
							break;
						case "beforeblur":
						case "afterblur":
							l = qn;
							break;
						case "click": if (n.button === 2) break e;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							l = Gn;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							l = Kn;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							l = ar;
							break;
						case ai:
						case oi:
						case si:
							l = Jn;
							break;
						case di:
							l = or;
							break;
						case "scroll":
						case "scrollend":
							l = Bn;
							break;
						case "wheel":
							l = sr;
							break;
						case "copy":
						case "cut":
						case "paste":
							l = Yn;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							l = rr;
							break;
						case "submit":
							l = ir;
							break;
						case "toggle":
						case "beforetoggle": l = cr;
					}
					var d = !!(t & 4), f = !d && (e === "scroll" || e === "scrollend"), p = d ? c === null ? null : c + "Capture" : c;
					d = [];
					for (var m = r, h; m !== null;) {
						var g = m;
						if (h = g.stateNode, g = g.tag, g !== 5 && g !== 26 && g !== 27 || h === null || p === null || (g = Tn(m, p), g != null && d.push(qf(m, g, h))), f) break;
						m = m.return;
					}
					0 < d.length && (c = new l(c, u, null, n, i), s.push({
						event: c,
						listeners: d
					}));
				}
			}
			if (!(t & 7)) {
				e: {
					if (l = e === "mouseover" || e === "pointerover", c = e === "mouseout" || e === "pointerout", l && n !== vn && (u = n.relatedTarget || n.fromElement) && (jt(u) || u[Ct])) break e;
					(c || l) && (u = i.window === i ? i : (l = i.ownerDocument) ? l.defaultView || l.parentWindow : window, c ? (l = n.relatedTarget || n.toElement, c = r, l = l ? jt(l) : null, l !== null && (f = o(l), d = l.tag, l !== f || d !== 5 && d !== 27 && d !== 6) && (l = null)) : (c = null, l = r), c !== l && (d = Gn, g = "onMouseLeave", p = "onMouseEnter", m = "mouse", (e === "pointerout" || e === "pointerover") && (d = rr, g = "onPointerLeave", p = "onPointerEnter", m = "pointer"), f = c == null ? u : Nt(c), h = l == null ? u : Nt(l), u = new d(g, m + "leave", c, n, i), u.target = f, u.relatedTarget = h, g = null, jt(i) === r && (d = new d(p, m + "enter", l, n, i), d.target = h, d.relatedTarget = f, g = d), f = g, d = c && l ? E(c, l, Yf) : null, c !== null && Xf(s, u, c, d, !1), l !== null && f !== null && Xf(s, f, l, d, !0)));
				}
				e: {
					if (c = r ? Nt(r) : window, l = c.nodeName && c.nodeName.toLowerCase(), l === "select" || l === "input" && c.type === "file") var _ = Or;
					else if (Sr(c)) {
						if (kr) _ = Rr;
						else {
							_ = Ir;
							var v = Fr;
						}
					} else l = c.nodeName, !l || l.toLowerCase() !== "input" || c.type !== "checkbox" && c.type !== "radio" ? r && pn(r.elementType) && (_ = Or) : _ = Lr;
					if (_ &&= _(e, r)) {
						Cr(s, _, n, i);
						break e;
					}
					v && v(e, c, r);
				}
				switch (v = r ? Nt(r) : window, e) {
					case "focusin":
						(Sr(v) || v.contentEditable === "true") && (Yr = v, Xr = r, Zr = null);
						break;
					case "focusout":
						Zr = Xr = Yr = null;
						break;
					case "mousedown":
						Qr = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						Qr = !1, $r(s, n, i);
						break;
					case "selectionchange": if (Jr) break;
					case "keydown":
					case "keyup": $r(s, n, i);
				}
				var y;
				if (ur) e: {
					switch (e) {
						case "compositionstart":
							var b = "onCompositionStart";
							break e;
						case "compositionend":
							b = "onCompositionEnd";
							break e;
						case "compositionupdate":
							b = "onCompositionUpdate";
							break e;
					}
					b = void 0;
				}
				else vr ? gr(e, n) && (b = "onCompositionEnd") : e === "keydown" && n.keyCode === 229 && (b = "onCompositionStart");
				b && (pr && n.locale !== "ko" && (vr || b !== "onCompositionStart" ? b === "onCompositionEnd" && vr && (y = Mn()) : (kn = i, An = "value" in kn ? kn.value : kn.textContent, vr = !0)), v = Jf(r, b), 0 < v.length && (b = new Xn(b, e, null, n, i), s.push({
					event: b,
					listeners: v
				}), y ? b.data = y : (y = _r(n), y !== null && (b.data = y)))), (y = fr ? yr(e, n) : br(e, n)) && (b = Jf(r, "onBeforeInput"), 0 < b.length && (v = new Xn("onBeforeInput", "beforeinput", null, n, i), s.push({
					event: v,
					listeners: b
				}), v.data = y)), If(s, e, r, n, i);
			}
			Vf(s, t);
		});
	}
	function qf(e, t, n) {
		return {
			instance: e,
			listener: t,
			currentTarget: n
		};
	}
	function Jf(e, t) {
		for (var n = t + "Capture", r = []; e !== null;) {
			var i = e, a = i.stateNode;
			if (i = i.tag, i !== 5 && i !== 26 && i !== 27 || a === null || (i = Tn(e, n), i != null && r.unshift(qf(e, i, a)), i = Tn(e, t), i != null && r.push(qf(e, i, a))), e.tag === 3) return r;
			e = e.return;
		}
		return [];
	}
	function Yf(e) {
		if (e === null) return null;
		do
			e = e.return;
		while (e && e.tag !== 5 && e.tag !== 27);
		return e || null;
	}
	function Xf(e, t, n, r, i) {
		for (var a = t._reactName, o = []; n !== null && n !== r;) {
			var s = n, c = s.alternate, l = s.stateNode;
			if (s = s.tag, c !== null && c === r) break;
			s !== 5 && s !== 26 && s !== 27 || l === null || (c = l, i ? (l = Tn(n, a), l != null && o.unshift(qf(n, l, c))) : i || (l = Tn(n, a), l != null && o.push(qf(n, l, c)))), n = n.return;
		}
		o.length !== 0 && e.push({
			event: t,
			listeners: o
		});
	}
	var Zf = /\r\n?/g, Qf = /\u0000|\uFFFD/g;
	function $f(e) {
		return (typeof e == "string" ? e : "" + e).replace(Zf, "\n").replace(Qf, "");
	}
	function ep(e, t) {
		return t = $f(t), $f(e) === t;
	}
	function $(e, t, n, r, a, o) {
		switch (n) {
			case "children":
				if (typeof r == "string") t === "body" || t === "textarea" && r === "" || ln(e, r);
				else if (typeof r == "number" || typeof r == "bigint") t !== "body" && ln(e, "" + r);
				else return;
				break;
			case "className":
				qt(e, "class", r);
				break;
			case "tabIndex":
				qt(e, "tabindex", r);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				qt(e, n, r);
				break;
			case "style":
				fn(e, r, o);
				return;
			case "data": if (t !== "object") {
				qt(e, "data", r);
				break;
			}
			case "src":
			case "href":
				if (r === "" && (t !== "a" || n !== "href") || r == null || typeof r == "function" || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = gn(r), e.setAttribute(n, r);
				break;
			case "action":
			case "formAction":
				if (typeof r == "function") {
					e.setAttribute(n, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
					break;
				}
				if (typeof o == "function" && (n === "formAction" ? (t !== "input" && $(e, t, "name", a.name, a, null), $(e, t, "formEncType", a.formEncType, a, null), $(e, t, "formMethod", a.formMethod, a, null), $(e, t, "formTarget", a.formTarget, a, null)) : ($(e, t, "encType", a.encType, a, null), $(e, t, "method", a.method, a, null), $(e, t, "target", a.target, a, null))), r == null || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = gn(r), e.setAttribute(n, r);
				break;
			case "onClick":
				r != null && (e.onclick = _n);
				return;
			case "onScroll":
				r != null && Q("scroll", e);
				return;
			case "onScrollEnd":
				r != null && Q("scrollend", e);
				return;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(i(61));
					if (n = r.__html, n != null) {
						if (a.children != null) throw Error(i(60));
						o?.__html !== n && (e.innerHTML = n);
					}
				}
				break;
			case "multiple":
				e.multiple = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "muted":
				e.muted = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "defaultValue":
			case "defaultChecked":
			case "innerHTML":
			case "ref":
			case "autoFocus": break;
			case "xlinkHref":
				if (r == null || typeof r == "function" || typeof r == "boolean" || typeof r == "symbol") {
					e.removeAttribute("xlink:href");
					break;
				}
				n = gn(r), e.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", n);
				break;
			case "contentEditable":
			case "spellCheck":
			case "draggable":
			case "value":
			case "autoReverse":
			case "externalResourcesRequired":
			case "focusable":
			case "preserveAlpha":
				r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "inert":
			case "allowFullScreen":
			case "async":
			case "autoPlay":
			case "controls":
			case "credentialless":
			case "default":
			case "defer":
			case "disabled":
			case "disablePictureInPicture":
			case "disableRemotePlayback":
			case "formNoValidate":
			case "hidden":
			case "loop":
			case "noModule":
			case "noValidate":
			case "open":
			case "playsInline":
			case "readOnly":
			case "required":
			case "reversed":
			case "scoped":
			case "seamless":
			case "itemScope":
				r && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, "") : e.removeAttribute(n);
				break;
			case "capture":
			case "download":
				!0 === r ? e.setAttribute(n, "") : !1 !== r && r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "cols":
			case "rows":
			case "size":
			case "span":
				r != null && typeof r != "function" && typeof r != "symbol" && !isNaN(r) && 1 <= r ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "rowSpan":
			case "start":
				r == null || typeof r == "function" || typeof r == "symbol" || isNaN(r) ? e.removeAttribute(n) : e.setAttribute(n, r);
				break;
			case "popover":
				Q("beforetoggle", e), Q("toggle", e), Kt(e, "popover", r);
				break;
			case "xlinkActuate":
				Jt(e, "http://www.w3.org/1999/xlink", "xlink:actuate", r);
				break;
			case "xlinkArcrole":
				Jt(e, "http://www.w3.org/1999/xlink", "xlink:arcrole", r);
				break;
			case "xlinkRole":
				Jt(e, "http://www.w3.org/1999/xlink", "xlink:role", r);
				break;
			case "xlinkShow":
				Jt(e, "http://www.w3.org/1999/xlink", "xlink:show", r);
				break;
			case "xlinkTitle":
				Jt(e, "http://www.w3.org/1999/xlink", "xlink:title", r);
				break;
			case "xlinkType":
				Jt(e, "http://www.w3.org/1999/xlink", "xlink:type", r);
				break;
			case "xmlBase":
				Jt(e, "http://www.w3.org/XML/1998/namespace", "xml:base", r);
				break;
			case "xmlLang":
				Jt(e, "http://www.w3.org/XML/1998/namespace", "xml:lang", r);
				break;
			case "xmlSpace":
				Jt(e, "http://www.w3.org/XML/1998/namespace", "xml:space", r);
				break;
			case "is":
				Kt(e, "is", r);
				break;
			case "innerText":
			case "textContent": return;
			default: if (!(2 < n.length) || n[0] !== "o" && n[0] !== "O" || n[1] !== "n" && n[1] !== "N") n = mn.get(n) || n, Kt(e, n, r);
			else return;
		}
		B = !0;
	}
	function tp(e, t, n, r, a, o) {
		switch (n) {
			case "style":
				fn(e, r, o);
				return;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(i(61));
					if (n = r.__html, n != null) {
						if (a.children != null) throw Error(i(60));
						o?.__html !== n && (e.innerHTML = n);
					}
				}
				break;
			case "children":
				if (typeof r == "string") ln(e, r);
				else if (typeof r == "number" || typeof r == "bigint") ln(e, "" + r);
				else return;
				break;
			case "onScroll":
				r != null && Q("scroll", e);
				return;
			case "onScrollEnd":
				r != null && Q("scrollend", e);
				return;
			case "onClick":
				r != null && (e.onclick = _n);
				return;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref":
			case "innerText":
			case "textContent": return;
			default:
				if (!Rt.hasOwnProperty(n)) e: {
					if (n[0] === "o" && n[1] === "n" && (a = n.endsWith("Capture"), o = n.slice(2, a ? n.length - 7 : void 0), t = e[St] || null, t = t == null ? null : t[n], typeof t == "function" && e.removeEventListener(o, t, a), typeof r == "function")) {
						typeof t != "function" && t !== null && (n in e ? e[n] = null : e.hasAttribute(n) && e.removeAttribute(n)), e.addEventListener(o, r, a);
						break e;
					}
					B = !0, n in e ? e[n] = r : !0 === r ? e.setAttribute(n, "") : Kt(e, n, r);
				}
				return;
		}
		B = !0;
	}
	function np(e, t, n) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "img":
				Q("error", e), Q("load", e);
				var r = !1, a = !1, o;
				for (o in n) if (n.hasOwnProperty(o)) {
					var s = n[o];
					if (s != null) switch (o) {
						case "src":
							r = !0;
							break;
						case "srcSet":
							a = !0;
							break;
						case "children":
						case "dangerouslySetInnerHTML": throw Error(i(137, t));
						default: $(e, t, o, s, n, null);
					}
				}
				a && $(e, t, "srcSet", n.srcSet, n, null), r && $(e, t, "src", n.src, n, null);
				return;
			case "input":
				Q("invalid", e);
				var c = o = s = a = null, l = null, u = null;
				for (r in n) if (n.hasOwnProperty(r)) {
					var d = n[r];
					if (d != null) switch (r) {
						case "name":
							a = d;
							break;
						case "type":
							s = d;
							break;
						case "checked":
							l = d;
							break;
						case "defaultChecked":
							u = d;
							break;
						case "value":
							o = d;
							break;
						case "defaultValue":
							c = d;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (d != null) throw Error(i(137, t));
							break;
						default: $(e, t, r, d, n, null);
					}
				}
				rn(e, o, c, l, u, s, a, !1);
				return;
			case "select":
				for (a in Q("invalid", e), r = s = o = null, n) if (n.hasOwnProperty(a) && (c = n[a], c != null)) switch (a) {
					case "value":
						o = c;
						break;
					case "defaultValue":
						s = c;
						break;
					case "multiple": r = c;
					default: $(e, t, a, c, n, null);
				}
				t = o, n = s, e.multiple = !!r, t == null ? n != null && on(e, !!r, n, !0) : on(e, !!r, t, !1);
				return;
			case "textarea":
				for (s in Q("invalid", e), o = a = r = null, n) if (n.hasOwnProperty(s) && (c = n[s], c != null)) switch (s) {
					case "value":
						r = c;
						break;
					case "defaultValue":
						a = c;
						break;
					case "children":
						o = c;
						break;
					case "dangerouslySetInnerHTML":
						if (c != null) throw Error(i(91));
						break;
					default: $(e, t, s, c, n, null);
				}
				cn(e, r, a, o);
				return;
			case "option":
				for (l in n) n.hasOwnProperty(l) && (r = n[l], r != null) && (l === "selected" ? e.selected = r && typeof r != "function" && typeof r != "symbol" : $(e, t, l, r, n, null));
				return;
			case "dialog":
				Q("beforetoggle", e), Q("toggle", e), Q("cancel", e), Q("close", e);
				break;
			case "iframe":
			case "object":
				Q("load", e);
				break;
			case "video":
			case "audio":
				for (r = 0; r < zf.length; r++) Q(zf[r], e);
				break;
			case "image":
				Q("error", e), Q("load", e);
				break;
			case "details":
				Q("toggle", e);
				break;
			case "embed":
			case "source":
			case "link": Q("error", e), Q("load", e);
			case "area":
			case "base":
			case "br":
			case "col":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "track":
			case "wbr":
			case "menuitem":
				for (u in n) if (n.hasOwnProperty(u) && (r = n[u], r != null)) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML": throw Error(i(137, t));
					default: $(e, t, u, r, n, null);
				}
				return;
			default: if (pn(t)) {
				for (d in n) n.hasOwnProperty(d) && (r = n[d], r !== void 0 && tp(e, t, d, r, n, void 0));
				return;
			}
		}
		for (c in n) n.hasOwnProperty(c) && (r = n[c], r != null && $(e, t, c, r, n, null));
	}
	var rp = {};
	function ip(e, t, n, r) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "input":
				var a = null, o = null, s = null, c = null, l = null, u = null, d = null;
				for (m in n) {
					var f = n[m];
					if (n.hasOwnProperty(m) && f != null) switch (m) {
						case "checked":
						case "value": break;
						case "defaultValue": l = f;
						default: r.hasOwnProperty(m) || $(e, t, m, null, r, f);
					}
				}
				for (var p in r) {
					var m = r[p];
					if (f = n[p], r.hasOwnProperty(p) && (m != null || f != null)) switch (p) {
						case "type":
							m !== f && (B = !0), o = m;
							break;
						case "name":
							m !== f && (B = !0), a = m;
							break;
						case "checked":
							m !== f && (B = !0), u = m;
							break;
						case "defaultChecked":
							m !== f && (B = !0), d = m;
							break;
						case "value":
							m !== f && (B = !0), s = m;
							break;
						case "defaultValue":
							m !== f && (B = !0), c = m;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (m != null) throw Error(i(137, t));
							break;
						default: m !== f && $(e, t, p, m, r, f);
					}
				}
				nn(e, s, c, l, u, d, o, a);
				return;
			case "select":
				for (o in m = s = c = p = null, n) if (l = n[o], n.hasOwnProperty(o) && l != null) switch (o) {
					case "value": break;
					case "multiple": m = l;
					default: r.hasOwnProperty(o) || $(e, t, o, null, r, l);
				}
				for (a in r) if (o = r[a], l = n[a], r.hasOwnProperty(a) && (o != null || l != null)) switch (a) {
					case "value":
						o !== l && (B = !0), p = o;
						break;
					case "defaultValue":
						o !== l && (B = !0), c = o;
						break;
					case "multiple": o !== l && (B = !0), s = o;
					default: o !== l && $(e, t, a, o, r, l);
				}
				t = c, n = s, r = m, p == null ? !!r != !!n && (t == null ? on(e, !!n, n ? [] : "", !1) : on(e, !!n, t, !0)) : on(e, !!n, p, !1);
				return;
			case "textarea":
				for (c in m = p = null, n) if (a = n[c], n.hasOwnProperty(c) && a != null && !r.hasOwnProperty(c)) switch (c) {
					case "value":
					case "children": break;
					default: $(e, t, c, null, r, a);
				}
				for (s in r) if (a = r[s], o = n[s], r.hasOwnProperty(s) && (a != null || o != null)) switch (s) {
					case "value":
						a !== o && (B = !0), p = a;
						break;
					case "defaultValue":
						a !== o && (B = !0), m = a;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (a != null) throw Error(i(91));
						break;
					default: a !== o && $(e, t, s, a, r, o);
				}
				sn(e, p, m);
				return;
			case "option":
				for (var h in n) p = n[h], n.hasOwnProperty(h) && p != null && !r.hasOwnProperty(h) && (h === "selected" ? e.selected = !1 : $(e, t, h, null, r, p));
				for (l in r) p = r[l], m = n[l], r.hasOwnProperty(l) && p !== m && (p != null || m != null) && (l === "selected" ? (p !== m && (B = !0), e.selected = p && typeof p != "function" && typeof p != "symbol") : $(e, t, l, p, r, m));
				return;
			case "img":
			case "link":
			case "area":
			case "base":
			case "br":
			case "col":
			case "embed":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "source":
			case "track":
			case "wbr":
			case "menuitem":
				for (var g in n) p = n[g], n.hasOwnProperty(g) && p != null && !r.hasOwnProperty(g) && $(e, t, g, null, r, p);
				for (u in r) if (p = r[u], m = n[u], r.hasOwnProperty(u) && p !== m && (p != null || m != null)) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML":
						if (p != null) throw Error(i(137, t));
						break;
					default: $(e, t, u, p, r, m);
				}
				return;
			default: if (pn(t)) {
				for (var _ in n) p = n[_], n.hasOwnProperty(_) && p !== void 0 && !r.hasOwnProperty(_) && tp(e, t, _, void 0, r, p);
				for (d in r) p = r[d], m = n[d], !r.hasOwnProperty(d) || p === m || p === void 0 && m === void 0 || tp(e, t, d, p, r, m);
				return;
			}
		}
		for (var v in n) p = n[v], n.hasOwnProperty(v) && p != null && !r.hasOwnProperty(v) && $(e, t, v, null, r, p);
		for (f in r) p = r[f], m = n[f], !r.hasOwnProperty(f) || p === m || p == null && m == null || $(e, t, f, p, r, m);
	}
	function ap(e) {
		switch (e) {
			case "css":
			case "script":
			case "font":
			case "img":
			case "image":
			case "input":
			case "link": return !0;
			default: return !1;
		}
	}
	function op() {
		if (typeof performance.getEntriesByType == "function") {
			for (var e = 0, t = 0, n = performance.getEntriesByType("resource"), r = 0; r < n.length; r++) {
				var i = n[r], a = i.transferSize, o = i.initiatorType, s = i.duration;
				if (a && s && ap(o)) {
					for (o = 0, s = i.responseEnd, r += 1; r < n.length; r++) {
						var c = n[r], l = c.startTime;
						if (l > s) break;
						var u = c.transferSize, d = c.initiatorType;
						u && ap(d) && (c = c.responseEnd, o += u * (c < s ? 1 : (s - l) / (c - l)));
					}
					if (--r, t += 8 * (a + o) / (i.duration / 1e3), e++, 10 < e) break;
				}
			}
			if (0 < e) return t / e / 1e6;
		}
		return navigator.connection && (e = navigator.connection.downlink, typeof e == "number") ? e : 5;
	}
	var sp = null, cp = null;
	function lp(e) {
		return e.nodeType === 9 ? e : e.ownerDocument;
	}
	function up(e) {
		switch (e) {
			case "http://www.w3.org/2000/svg": return 1;
			case "http://www.w3.org/1998/Math/MathML": return 2;
			default: return 0;
		}
	}
	function dp(e, t) {
		if (e === 0) switch (t) {
			case "svg": return 1;
			case "math": return 2;
			default: return 0;
		}
		return e === 1 && t === "foreignObject" ? 0 : e;
	}
	function fp(e, t, n, r) {
		return n = lp(n).createElement(e), n[xt] = r, n[St] = t, np(n, e, t), Ft(n), n;
	}
	function pp(e, t) {
		return e === "textarea" || e === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.children == "bigint" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
	}
	var mp = null;
	function hp() {
		var e = window.event;
		return e && e.type === "popstate" ? e !== mp && (mp = e, !0) : (mp = null, !1);
	}
	var gp = typeof setTimeout == "function" ? setTimeout : void 0, _p = typeof clearTimeout == "function" ? clearTimeout : void 0, vp = typeof Promise == "function" ? Promise : void 0, yp = typeof requestAnimationFrame == "function" ? requestAnimationFrame : gp, bp = typeof queueMicrotask == "function" ? queueMicrotask : vp === void 0 ? gp : function(e) {
		return vp.resolve(null).then(e).catch(xp);
	};
	function xp(e) {
		setTimeout(function() {
			throw e;
		});
	}
	function Sp(e) {
		return e === "head";
	}
	function Cp(e, t) {
		var n = t, r = 0;
		do {
			var i = n.nextSibling;
			if (e.removeChild(n), i && i.nodeType === 8) {
				if (n = i.data, n === "/$" || n === "/&") {
					if (r === 0) {
						e.removeChild(i), Hh(t);
						return;
					}
					r--;
				} else if (n === "$" || n === "$?" || n === "$~" || n === "$!" || n === "&") r++;
				else if (n === "html") _m(e.ownerDocument.documentElement);
				else if (n === "head") {
					n = e.ownerDocument.head, _m(n);
					for (var a = n.firstChild; a;) {
						var o = a.nextSibling, s = a.nodeName;
						a[Ot] || s === "SCRIPT" || s === "STYLE" || s === "LINK" && a.rel.toLowerCase() === "stylesheet" || n.removeChild(a), a = o;
					}
				} else n === "body" && _m(e.ownerDocument.body);
			}
			n = i;
		} while (n);
		Hh(t);
	}
	function wp(e, t) {
		var n = e;
		e = 0;
		do {
			var r = n.nextSibling;
			if (n.nodeType === 1 ? t ? (n._stashedDisplay = n.style.display, n.style.display = "none") : (n.style.display = n._stashedDisplay || "", n.getAttribute("style") === "" && n.removeAttribute("style")) : n.nodeType === 3 && (t ? (n._stashedText = n.nodeValue, n.nodeValue = "") : n.nodeValue = n._stashedText || ""), r && r.nodeType === 8) {
				if (n = r.data, n === "/$") {
					if (e === 0) break;
					e--;
				} else n !== "$" && n !== "$?" && n !== "$~" && n !== "$!" || e++;
			}
			n = r;
		} while (n);
	}
	function Tp(e, t, n) {
		if (t = CSS.escape(t) === t ? t : "r-" + btoa(t).replace(/=/g, ""), e.style.viewTransitionName = t, n != null && (e.style.viewTransitionClass = n), n = getComputedStyle(e), n.display === "inline") {
			if (t = e.getClientRects(), t.length === 1) var r = 1;
			else for (var i = r = 0; i < t.length; i++) {
				var a = t[i];
				0 < a.width && 0 < a.height && r++;
			}
			r === 1 && (e = e.style, e.display = t.length === 1 ? "inline-block" : "block", e.marginTop = "-" + n.paddingTop, e.marginBottom = "-" + n.paddingBottom);
		}
	}
	function Ep(e, t) {
		e = e.style, t = t.style;
		var n = t == null ? null : t.hasOwnProperty("viewTransitionName") ? t.viewTransitionName : t.hasOwnProperty("view-transition-name") ? t["view-transition-name"] : null;
		e.viewTransitionName = n == null || typeof n == "boolean" ? "" : ("" + n).trim(), n = t == null ? null : t.hasOwnProperty("viewTransitionClass") ? t.viewTransitionClass : t.hasOwnProperty("view-transition-class") ? t["view-transition-class"] : null, e.viewTransitionClass = n == null || typeof n == "boolean" ? "" : ("" + n).trim(), e.display === "inline-block" && (t == null ? e.display = e.margin = "" : (n = t.display, e.display = n == null || typeof n == "boolean" ? "" : n, n = t.margin, n == null ? (n = t.hasOwnProperty("marginTop") ? t.marginTop : t["margin-top"], e.marginTop = n == null || typeof n == "boolean" ? "" : n, t = t.hasOwnProperty("marginBottom") ? t.marginBottom : t["margin-bottom"], e.marginBottom = t == null || typeof t == "boolean" ? "" : t) : e.margin = n));
	}
	function Dp(e, t, n) {
		return n = n.ownerDocument.defaultView, {
			rect: e,
			abs: t.position === "absolute" || t.position === "fixed",
			clip: t.clipPath !== "none" || t.overflow !== "visible" || t.filter !== "none" || t.mask !== "none" || t.mask !== "none" || t.borderRadius !== "0px",
			view: 0 <= e.bottom && 0 <= e.right && e.top <= n.innerHeight && e.left <= n.innerWidth
		};
	}
	function Op(e) {
		return Dp(e.getBoundingClientRect(), getComputedStyle(e), e);
	}
	function kp(e) {
		var t = e.getBoundingClientRect();
		t = new DOMRect(t.x + 2e4, t.y + 2e4, t.width, t.height);
		var n = getComputedStyle(e);
		return Dp(t, n, e);
	}
	function Ap(e) {
		return e.documentElement.clientHeight;
	}
	function jp(e) {
		this.addEventListener("load", e), this.addEventListener("error", e);
	}
	function Mp(e, t, n, r, i, a, o, s, c) {
		var l = t.nodeType === 9 ? t : t.ownerDocument;
		try {
			var u = l.startViewTransition({
				update: function() {
					var t = l.defaultView, n = t.navigation && t.navigation.transition, o = l.fonts.status;
					r();
					var s = [];
					if (o === "loaded" && (Ap(l), l.fonts.status === "loading" && s.push(l.fonts.ready)), o = s.length, e !== null) for (var c = e.suspenseyImages, u = 0, d = 0; d < c.length; d++) {
						var f = c[d];
						if (!f.complete) {
							var p = f.getBoundingClientRect();
							if (0 < p.bottom && 0 < p.right && p.top < t.innerHeight && p.left < t.innerWidth) {
								if (u += Xm(f), u > $m) {
									s.length = o;
									break;
								}
								f = new Promise(jp.bind(f)), s.push(f);
							}
						}
					}
					if (0 < s.length) return t = Promise.race([Promise.all(s), new Promise(function(e) {
						return setTimeout(e, 500);
					})]).then(i, i), (n ? Promise.allSettled([n.finished, t]) : t).then(a, a);
					if (i(), n) return n.finished.then(a, a);
					a();
				},
				types: n
			});
			l.__reactViewTransition = u;
			var d = [];
			return u.ready.then(function() {
				for (var e = l.documentElement.getAnimations({ subtree: !0 }), t = 0; t < e.length; t++) {
					var n = e[t], r = n.effect, i = r.pseudoElement;
					if (i != null && i.startsWith("::view-transition")) {
						d.push(n), n = r.getKeyframes();
						for (var a = i = void 0, s = !0, c = 0; c < n.length; c++) {
							var u = n[c], f = u.width;
							if (i === void 0) i = f;
							else if (i !== f) {
								s = !1;
								break;
							}
							if (f = u.height, a === void 0) a = f;
							else if (a !== f) {
								s = !1;
								break;
							}
							delete u.width, delete u.height, u.transform === "none" && delete u.transform;
						}
						s && i !== void 0 && a !== void 0 && (r.setKeyframes(n), s = getComputedStyle(r.target, r.pseudoElement), s.width !== i || s.height !== a) && (s = n[0], s.width = i, s.height = a, s = n[n.length - 1], s.width = i, s.height = a, r.setKeyframes(n));
					}
				}
				o();
			}, function(e) {
				l.__reactViewTransition === u && (l.__reactViewTransition = null);
				try {
					if (typeof e == "object" && e) switch (e.name) {
						case "InvalidStateError": (e.message === "View transition was skipped because document visibility state is hidden." || e.message === "Skipping view transition because document visibility state has become hidden." || e.message === "Skipping view transition because viewport size changed." || e.message === "Transition was aborted because of invalid state") && (e = null);
					}
					e !== null && c(e);
				} finally {
					r(), i(), o();
				}
			}), u.finished.finally(function() {
				for (var e = 0; e < d.length; e++) d[e].cancel();
				l.__reactViewTransition === u && (l.__reactViewTransition = null), s();
			}), u;
		} catch {
			return r(), i(), o(), null;
		}
	}
	function Np(e, t) {
		this._scope = document.documentElement, this._selector = "::view-transition-" + e + "(" + t + ")";
	}
	Np.prototype.animate = function(e, t) {
		return t = typeof t == "number" ? { duration: t } : D({}, t), t.pseudoElement = this._selector, this._scope.animate(e, t);
	}, Np.prototype.getAnimations = function() {
		for (var e = this._scope, t = this._selector, n = e.getAnimations({ subtree: !0 }), r = [], i = 0; i < n.length; i++) {
			var a = n[i].effect;
			a !== null && a.target === e && a.pseudoElement === t && r.push(n[i]);
		}
		return r;
	}, Np.prototype.getComputedStyle = function() {
		return getComputedStyle(this._scope, this._selector);
	};
	function Pp(e) {
		return {
			name: e,
			group: new Np("group", e),
			imagePair: new Np("image-pair", e),
			old: new Np("old", e),
			new: new Np("new", e)
		};
	}
	function Fp(e) {
		this._fragmentFiber = e, this._observers = this._eventListeners = null;
	}
	Fp.prototype.addEventListener = function(e, t, n) {
		var r = null, i = null;
		if (!(n != null && typeof n != "boolean" && (r = n.signal || null, r !== null && r.aborted))) {
			this._eventListeners === null && (this._eventListeners = []);
			var a = this._eventListeners;
			if (Bp(a, e, t, n) === -1) {
				var o = this, s = t;
				n != null && typeof n != "boolean" && !0 === n.once && (s = function(r) {
					o.removeEventListener(e, t, n), typeof t == "function" ? t.call(this, r) : t.handleEvent(r);
				}), r !== null && (i = o.removeEventListener.bind(o, e, t, n), r.addEventListener("abort", i, { once: !0 }), i = r.removeEventListener.bind(r, "abort", i)), r = Rp(n), a.push({
					type: e,
					listener: t,
					optionsOrUseCapture: n,
					attachedListener: s,
					cleanup: i
				}), h(this._fragmentFiber.child, !1, Ip, e, s, r);
			}
			this._eventListeners = a;
		}
	};
	function Ip(e, t, n, r) {
		return b(e).addEventListener(t, n, r), !1;
	}
	Fp.prototype.removeEventListener = function(e, t, n) {
		var r = this._eventListeners;
		if (r !== null && (t = Bp(r, e, t, n), t !== -1)) {
			var i = r[t];
			n = i.attachedListener;
			var a = i.cleanup;
			i = Rp(i.optionsOrUseCapture), h(this._fragmentFiber.child, !1, Lp, e, n, i), r.splice(t, 1), a !== null && a();
		}
	};
	function Lp(e, t, n, r) {
		return b(e).removeEventListener(t, n, r), !1;
	}
	function Rp(e) {
		return e != null && typeof e != "boolean" && (!0 === e.once || e.signal instanceof AbortSignal) ? {
			capture: e.capture,
			passive: e.passive
		} : e;
	}
	function zp(e) {
		return e == null ? "c=0" : typeof e == "boolean" ? "c=" + (e ? "1" : "0") : "c=" + (e.capture ? "1" : "0");
	}
	function Bp(e, t, n, r) {
		if (e.length === 0) return -1;
		r = zp(r);
		for (var i = 0; i < e.length; i++) {
			var a = e[i];
			if (a.type === t && a.listener === n && zp(a.optionsOrUseCapture) === r) return i;
		}
		return -1;
	}
	Fp.prototype.dispatchEvent = function(e) {
		var t = g(this._fragmentFiber);
		if (t === null) return !0;
		t = b(t);
		var n = this._eventListeners;
		if (n !== null && 0 < n.length || !e.bubbles) {
			var r = t.nodeType === 9 ? t.createComment("") : document.createTextNode("");
			if (n) for (var i = 0; i < n.length; i++) {
				var a = n[i];
				r.addEventListener(a.type, a.attachedListener, Rp(a.optionsOrUseCapture));
			}
			if (t.appendChild(r), e = r.dispatchEvent(e), n) for (i = 0; i < n.length; i++) a = n[i], r.removeEventListener(a.type, a.attachedListener, Rp(a.optionsOrUseCapture));
			return t.removeChild(r), e;
		}
		return t.dispatchEvent(e);
	}, Fp.prototype.focus = function(e) {
		h(this._fragmentFiber.child, !0, Vp, e, void 0, void 0);
	};
	function Vp(e, t) {
		return e.tag !== 6 && (e = b(e), pm(e, t));
	}
	Fp.prototype.focusLast = function(e) {
		var t = [];
		h(this._fragmentFiber.child, !0, Hp, t, void 0, void 0);
		for (var n = t.length - 1; 0 <= n && !Vp(t[n], e); n--);
	};
	function Hp(e, t) {
		return t.push(e), !1;
	}
	Fp.prototype.blur = function() {
		var e = g(this._fragmentFiber);
		e !== null && (e = b(e), e = lp(e).activeElement, e !== null && h(this._fragmentFiber.child, !1, Up, e, void 0, void 0));
	};
	function Up(e, t) {
		return e.tag !== 6 && (e = b(e), e === t || e.contains(t) ? (t.blur(), !0) : !1);
	}
	Fp.prototype.observeUsing = function(e) {
		this._observers === null && (this._observers = /* @__PURE__ */ new Set()), this._observers.add(e), h(this._fragmentFiber.child, !1, Wp, e, void 0, void 0);
	};
	function Wp(e, t) {
		return e.tag === 6 || (e = b(e), t.observe(e)), !1;
	}
	Fp.prototype.unobserveUsing = function(e) {
		var t = this._observers;
		if (t !== null && t.has(e)) {
			t.delete(e), h(this._fragmentFiber.child, !1, Gp, e, void 0, void 0);
			for (var n = t = 0; n < Kp.length; n++) {
				var r = Kp[n];
				r.fragmentInstance === this && r.observer === e ? e.unobserve(r.instance) : Kp[t++] = r;
			}
			Kp.length = t;
		}
	};
	function Gp(e, t) {
		return e.tag === 6 || (e = b(e), t.unobserve(e)), !1;
	}
	var Kp = [], qp = !1;
	function Jp(e, t, n) {
		Kp.push({
			fragmentInstance: e,
			observer: t,
			instance: n
		}), qp || (qp = !0, mm(function() {
			qp = !1;
			var e = Kp;
			Kp = [];
			for (var t = 0; t < e.length; t++) {
				var n = e[t];
				n.observer.unobserve(n.instance);
			}
		}));
	}
	Fp.prototype.getClientRects = function() {
		var e = [];
		return h(this._fragmentFiber.child, !1, Yp, e, void 0, void 0), e;
	};
	function Yp(e, t) {
		if (e.tag === 6) {
			e = e.stateNode;
			var n = e.ownerDocument.createRange();
			n.selectNodeContents(e), t.push.apply(t, n.getClientRects());
		} else e = b(e), t.push.apply(t, e.getClientRects());
		return !1;
	}
	Fp.prototype.getRootNode = function(e) {
		var t = g(this._fragmentFiber);
		return t === null ? this : b(t).getRootNode(e);
	}, Fp.prototype.compareDocumentPosition = function(e) {
		var t = g(this._fragmentFiber);
		if (t === null) return Node.DOCUMENT_POSITION_DISCONNECTED;
		var n = [];
		h(this._fragmentFiber.child, !1, Hp, n, void 0, void 0);
		var r = b(t);
		if (n.length === 0) {
			if (n = r, _(this._fragmentFiber)) {
				e: {
					for (t = this._fragmentFiber.return; t !== null;) {
						if (t.tag === 4) {
							t = t.stateNode.containerInfo;
							break e;
						}
						if (t.tag === 3 || t.tag === 5 || t.tag === 27) break;
						t = t.return;
					}
					t = null;
				}
				t != null && (n = t);
			}
			t = this._fragmentFiber;
			var i = r = n.compareDocumentPosition(e);
			return n === e ? i = Node.DOCUMENT_POSITION_CONTAINS : r & Node.DOCUMENT_POSITION_CONTAINED_BY && (n = v(t)[1], n === null ? i = Node.DOCUMENT_POSITION_PRECEDING : (e = b(n).compareDocumentPosition(e), i = e === 0 || e & Node.DOCUMENT_POSITION_FOLLOWING ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING)), i |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
		}
		t = b(n[0]), i = b(n[n.length - 1]);
		var a = _(this._fragmentFiber) ? t.parentElement : r;
		if (a == null) return Node.DOCUMENT_POSITION_DISCONNECTED;
		r = a.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_CONTAINED_BY, a = a.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		var o = t.compareDocumentPosition(e), s = i.compareDocumentPosition(e), c = o & Node.DOCUMENT_POSITION_CONTAINED_BY || s & Node.DOCUMENT_POSITION_CONTAINED_BY;
		return s = r && a && o & Node.DOCUMENT_POSITION_FOLLOWING && s & Node.DOCUMENT_POSITION_PRECEDING, t = r && t === e || a && i === e || c || s ? Node.DOCUMENT_POSITION_CONTAINED_BY : !r && t === e || !a && i === e ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC : o, t & Node.DOCUMENT_POSITION_DISCONNECTED || t & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC || Xp(t, this._fragmentFiber, n[0], n[n.length - 1], e) ? t : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
	};
	function Xp(e, t, n, r, i) {
		var a = jt(i);
		if (e & Node.DOCUMENT_POSITION_CONTAINED_BY) {
			if (n = !!a) e: {
				for (; a !== null;) {
					if (a.tag === 7 && (a === t || a.alternate === t)) {
						n = !0;
						break e;
					}
					a = a.return;
				}
				n = !1;
			}
			return n;
		}
		if (e & Node.DOCUMENT_POSITION_CONTAINS) {
			if (a === null) return a = i.ownerDocument, i === a || i === a.documentElement || i === a.body;
			e: {
				for (a = t, t = g(t); a !== null;) {
					if (!(a.tag !== 5 && a.tag !== 3 && a.tag !== 27 || a !== t && a.alternate !== t)) {
						a = !0;
						break e;
					}
					a = a.return;
				}
				a = !1;
			}
			return a;
		}
		return e & Node.DOCUMENT_POSITION_PRECEDING ? ((t = !!a) && !(t = a === n) && (t = E(n, a, T), t === null ? t = !1 : (h(t, !0, C, a, n), a = x, x = null, t = a !== null)), t) : e & Node.DOCUMENT_POSITION_FOLLOWING ? ((t = !!a) && !(t = a === r) && (t = E(r, a, T), t === null ? t = !1 : (h(t, !0, w, a, r), a = x, S = x = null, t = a !== null)), t) : !1;
	}
	function Zp(e, t) {
		var n = e.ownerDocument.createRange();
		n.selectNodeContents(e), e = n.getBoundingClientRect(), window.scrollTo(window.scrollX + e.left, t ? window.scrollY + e.top : window.scrollY + e.bottom - window.innerHeight);
	}
	Fp.prototype.scrollIntoView = function(e) {
		if (typeof e == "object") throw Error(i(566));
		var t = [];
		h(this._fragmentFiber.child, !1, Hp, t, void 0, void 0);
		var n = !1 !== e;
		if (t.length === 0) {
			var r = v(this._fragmentFiber);
			if (r = n ? r[1] || r[0] || g(this._fragmentFiber) : r[0] || r[1], r === null) return;
			if (r.tag === 6) {
				e = b(r), Zp(e, n);
				return;
			}
			if (r = b(r), r.nodeType !== 9) {
				if (r.nodeType === 11) {
					n = "host" in r ? r.host : null, n !== null && n.scrollIntoView(e);
					return;
				}
				r.scrollIntoView(e);
			}
		}
		for (r = n ? t.length - 1 : 0; r !== (n ? -1 : t.length);) {
			var a = t[r];
			a.tag === 6 ? (a = b(a), Zp(a, n)) : b(a).scrollIntoView(e), r += n ? -1 : 1;
		}
	};
	function Qp(e, t) {
		return e = b(e), $p(e, t), !1;
	}
	function $p(e, t) {
		e.reactFragments ??= /* @__PURE__ */ new Set(), e.reactFragments.add(t);
	}
	function em(e, t) {
		var n = t._eventListeners;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var i = n[r];
			e.addEventListener(i.type, i.attachedListener, Rp(i.optionsOrUseCapture));
		}
		e.nodeType !== 3 && (n = t._observers, n !== null && n.forEach(function(n) {
			for (var r = 0, i = 0; i < Kp.length; i++) {
				var a = Kp[i];
				(a.fragmentInstance !== t || a.observer !== n || a.instance !== e) && (Kp[r++] = a);
			}
			Kp.length = r, n.observe(e);
		}), $p(e, t));
	}
	function tm(e, t) {
		var n = t._eventListeners;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var i = n[r];
			e.removeEventListener(i.type, i.attachedListener, Rp(i.optionsOrUseCapture));
		}
		e.nodeType !== 3 && (n = t._observers, n !== null && n.forEach(function(n) {
			typeof n.rootMargin == "string" ? Jp(t, n, e) : n.unobserve(e);
		}), e.reactFragments != null && e.reactFragments.delete(t));
	}
	function nm(e) {
		var t = e.firstChild;
		for (t && t.nodeType === 10 && (t = t.nextSibling); t;) {
			var n = t;
			switch (t = t.nextSibling, n.nodeName) {
				case "HTML":
				case "HEAD":
				case "BODY":
					nm(n), At(n);
					continue;
				case "SCRIPT":
				case "STYLE": continue;
				case "LINK": if (n.rel.toLowerCase() === "stylesheet") continue;
			}
			e.removeChild(n);
		}
	}
	function rm(e, t, n, r) {
		for (; e.nodeType === 1;) {
			var i = n;
			if (e.nodeName.toLowerCase() !== t.toLowerCase()) {
				if (!r && (e.nodeName !== "INPUT" || e.type !== "hidden")) break;
			} else if (!r) {
				if (t === "input" && e.type === "hidden") {
					var a = i.name == null ? null : "" + i.name;
					if (i.type === "hidden" && e.getAttribute("name") === a) return e;
				} else return e;
			} else if (!e[Ot]) switch (t) {
				case "meta":
					if (!e.hasAttribute("itemprop")) break;
					return e;
				case "link":
					if (a = e.getAttribute("rel"), a === "stylesheet" && e.hasAttribute("data-precedence") || a !== i.rel || e.getAttribute("href") !== (i.href == null || i.href === "" ? null : i.href) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin) || e.getAttribute("title") !== (i.title == null ? null : i.title)) break;
					return e;
				case "style":
					if (e.hasAttribute("data-precedence")) break;
					return e;
				case "script":
					if (a = e.getAttribute("src"), (a !== (i.src == null ? null : i.src) || e.getAttribute("type") !== (i.type == null ? null : i.type) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin)) && a && e.hasAttribute("async") && !e.hasAttribute("itemprop")) break;
					return e;
				default: return e;
			}
			if (e = lm(e.nextSibling), e === null) break;
		}
		return null;
	}
	function im(e, t, n) {
		if (t === "") return null;
		for (; e.nodeType !== 3;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !n || (e = lm(e.nextSibling), e === null)) return null;
		return e;
	}
	function am(e, t) {
		for (; e.nodeType !== 8;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !t || (e = lm(e.nextSibling), e === null)) return null;
		return e;
	}
	function om(e) {
		return e.data === "$?" || e.data === "$~";
	}
	function sm(e) {
		return e.data === "$!" || e.data === "$?" && e.ownerDocument.readyState !== "loading";
	}
	function cm(e, t) {
		var n = e.ownerDocument;
		if (e.data === "$~") e._reactRetry = t;
		else if (e.data !== "$?" || n.readyState !== "loading") t();
		else {
			var r = function() {
				t(), n.removeEventListener("DOMContentLoaded", r);
			};
			n.addEventListener("DOMContentLoaded", r), e._reactRetry = r;
		}
	}
	function lm(e) {
		for (; e != null; e = e.nextSibling) {
			var t = e.nodeType;
			if (t === 1 || t === 3) break;
			if (t === 8) {
				if (t = e.data, t === "$" || t === "$!" || t === "$?" || t === "$~" || t === "&" || t === "F!" || t === "F") break;
				if (t === "/$" || t === "/&") return null;
			}
		}
		return e;
	}
	var um = null;
	function dm(e) {
		e = e.nextSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "/$" || n === "/&") {
					if (t === 0) return lm(e.nextSibling);
					t--;
				} else n !== "$" && n !== "$!" && n !== "$?" && n !== "$~" && n !== "&" || t++;
			}
			e = e.nextSibling;
		}
		return null;
	}
	function fm(e) {
		e = e.previousSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "$" || n === "$!" || n === "$?" || n === "$~" || n === "&") {
					if (t === 0) return e;
					t--;
				} else n !== "/$" && n !== "/&" || t++;
			}
			e = e.previousSibling;
		}
		return null;
	}
	function pm(e, t) {
		function n() {
			r = !0;
		}
		if (e.ownerDocument.activeElement === e) return !0;
		var r = !1;
		try {
			e.ownerDocument.addEventListener("focus", n, !0), (e.focus || HTMLElement.prototype.focus).call(e, t);
		} finally {
			e.ownerDocument.removeEventListener("focus", n, !0);
		}
		return r;
	}
	function mm(e) {
		yp(function() {
			yp(function(t) {
				return e(t);
			});
		});
	}
	function hm(e, t, n) {
		switch (t = lp(n), e) {
			case "html":
				if (e = t.documentElement, !e) throw Error(i(452));
				return e;
			case "head":
				if (e = t.head, !e) throw Error(i(453));
				return e;
			case "body":
				if (e = t.body, !e) throw Error(i(454));
				return e;
			default: throw Error(i(451));
		}
	}
	function gm(e, t, n) {
		for (var r in n) {
			var i = n[r];
			n.hasOwnProperty(r) && i != null && $(e, t, r, null, rp, i);
		}
		n.dangerouslySetInnerHTML != null && (e.textContent = ""), e.onclick === _n && (e.onclick = null), At(e);
	}
	function _m(e) {
		for (var t = e.attributes; t.length;) e.removeAttributeNode(t[0]);
		At(e);
	}
	var vm = /* @__PURE__ */ new Map(), ym = /* @__PURE__ */ new Set();
	function bm(e) {
		if (typeof e.getRootNode == "function") {
			var t = e.getRootNode();
			if (t.nodeType === 9 || t.nodeType === 11) return t;
		}
		return e.nodeType === 9 ? e : e.ownerDocument;
	}
	var xm = L.d;
	L.d = {
		f: Sm,
		r: Cm,
		D: Em,
		C: Dm,
		L: Om,
		m: km,
		X: jm,
		S: Am,
		M: Mm
	};
	function Sm() {
		var e = xm.f(), t = zd();
		return e || t;
	}
	function Cm(e) {
		var t = Mt(e);
		t !== null && t.tag === 5 && t.type === "form" ? tc(t) : xm.r(e);
	}
	var wm = typeof document > "u" ? null : document;
	function Tm(e, t, n) {
		var r = wm;
		if (r && typeof t == "string" && t) {
			var i = tn(t);
			i = "link[rel=\"" + e + "\"][href=\"" + i + "\"]", typeof n == "string" && (i += "[crossorigin=\"" + n + "\"]"), ym.has(i) || (ym.add(i), e = {
				rel: e,
				crossOrigin: n,
				href: t
			}, r.querySelector(i) === null && (t = r.createElement("link"), np(t, "link", e), Ft(t), r.head.appendChild(t)));
		}
	}
	function Em(e) {
		xm.D(e), Tm("dns-prefetch", e, null);
	}
	function Dm(e, t) {
		xm.C(e, t), Tm("preconnect", e, t);
	}
	function Om(e, t, n) {
		xm.L(e, t, n);
		var r = wm;
		if (r && e && t) {
			var i = "link[rel=\"preload\"][as=\"" + tn(t) + "\"]";
			t === "image" && n && n.imageSrcSet ? (i += "[imagesrcset=\"" + tn(n.imageSrcSet) + "\"]", typeof n.imageSizes == "string" && (i += "[imagesizes=\"" + tn(n.imageSizes) + "\"]")) : i += "[href=\"" + tn(e) + "\"]";
			var a = i;
			switch (t) {
				case "style":
					a = Pm(e);
					break;
				case "script": a = Rm(e);
			}
			if (!(vm.has(a) || (e = D({
				rel: "preload",
				href: t === "image" && n && n.imageSrcSet ? void 0 : e,
				as: t
			}, n), vm.set(a, e), r.querySelector(i) !== null || t === "style" && r.querySelector(Fm(a)) || t === "script" && r.querySelector(zm(a))))) {
				var o = r.createElement("link");
				np(o, "link", e), t === "style" && (o[kt] = !0, o.onload = o.onerror = function() {
					It(o);
				}), Ft(o), r.head.appendChild(o);
			}
		}
	}
	function km(e, t) {
		xm.m(e, t);
		var n = wm;
		if (n && e) {
			var r = t && typeof t.as == "string" ? t.as : "script", i = "link[rel=\"modulepreload\"][as=\"" + tn(r) + "\"][href=\"" + tn(e) + "\"]", a = i;
			switch (r) {
				case "audioworklet":
				case "paintworklet":
				case "serviceworker":
				case "sharedworker":
				case "worker":
				case "script": a = Rm(e);
			}
			if (!vm.has(a) && (e = D({
				rel: "modulepreload",
				href: e
			}, t), vm.set(a, e), n.querySelector(i) === null)) {
				switch (r) {
					case "audioworklet":
					case "paintworklet":
					case "serviceworker":
					case "sharedworker":
					case "worker":
					case "script": if (n.querySelector(zm(a))) return;
				}
				r = n.createElement("link"), np(r, "link", e), Ft(r), n.head.appendChild(r);
			}
		}
	}
	function Am(e, t, n) {
		xm.S(e, t, n);
		var r = wm;
		if (r && e) {
			var i = Pt(r).hoistableStyles, a = Pm(e);
			t ||= "default";
			var o = i.get(a);
			if (!o) {
				var s = {
					loading: 0,
					preload: null
				};
				if (o = r.querySelector(Fm(a))) s.loading = 5;
				else {
					e = D({
						rel: "stylesheet",
						href: e,
						"data-precedence": t
					}, n), (n = vm.get(a)) && Hm(e, n);
					var c = o = r.createElement("link");
					Ft(c), np(c, "link", e), c._p = new Promise(function(e, t) {
						c.onload = e, c.onerror = t;
					}), c.addEventListener("load", function() {
						s.loading |= 1;
					}), c.addEventListener("error", function() {
						s.loading |= 2;
					}), s.loading |= 4, Vm(o, t, r);
				}
				o = {
					type: "stylesheet",
					instance: o,
					count: 1,
					state: s
				}, i.set(a, o);
			}
		}
	}
	function jm(e, t) {
		xm.X(e, t);
		var n = wm;
		if (n && e) {
			var r = Pt(n).hoistableScripts, i = Rm(e), a = r.get(i);
			a || (a = n.querySelector(zm(i)), a || (e = D({
				src: e,
				async: !0
			}, t), (t = vm.get(i)) && Um(e, t), a = n.createElement("script"), Ft(a), np(a, "link", e), n.head.appendChild(a)), a = {
				type: "script",
				instance: a,
				count: 1,
				state: null
			}, r.set(i, a));
		}
	}
	function Mm(e, t) {
		xm.M(e, t);
		var n = wm;
		if (n && e) {
			var r = Pt(n).hoistableScripts, i = Rm(e), a = r.get(i);
			a || (a = n.querySelector(zm(i)), a || (e = D({
				src: e,
				async: !0,
				type: "module"
			}, t), (t = vm.get(i)) && Um(e, t), a = n.createElement("script"), Ft(a), np(a, "link", e), n.head.appendChild(a)), a = {
				type: "script",
				instance: a,
				count: 1,
				state: null
			}, r.set(i, a));
		}
	}
	function Nm(e, t, n, r) {
		var a = (a = Se.current) ? bm(a) : null;
		if (!a) throw Error(i(446));
		switch (e) {
			case "meta":
			case "title": return null;
			case "style": return typeof n.precedence == "string" && typeof n.href == "string" ? (n = Pm(n.href), t = Pt(a).hoistableStyles, r = t.get(n), r || (r = {
				type: "style",
				instance: null,
				count: 0,
				state: null
			}, t.set(n, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			case "link":
				if (n.rel === "stylesheet" && typeof n.href == "string" && typeof n.precedence == "string") {
					e = Pm(n.href);
					var o = Pt(a).hoistableStyles, s = o.get(e);
					if (s || (a = a.ownerDocument || a, s = {
						type: "stylesheet",
						instance: null,
						count: 0,
						state: {
							loading: 0,
							preload: null
						}
					}, o.set(e, s), (o = a.querySelector(Fm(e))) ? o._p || (s.instance = o, s.state.loading = 5) : (o = vm.get(e), o || (o = {
						rel: "preload",
						as: "style",
						href: n.href,
						crossOrigin: n.crossOrigin,
						integrity: n.integrity,
						media: n.media,
						hrefLang: n.hrefLang,
						referrerPolicy: n.referrerPolicy
					}, vm.set(e, o)), Lm(a, e, o, s.state))), t && r === null) throw Error(i(528, ""));
					return s;
				}
				if (t && r !== null) throw Error(i(529, ""));
				return null;
			case "script": return t = n.async, n = n.src, typeof n == "string" && t && typeof t != "function" && typeof t != "symbol" ? (n = Rm(n), t = Pt(a).hoistableScripts, r = t.get(n), r || (r = {
				type: "script",
				instance: null,
				count: 0,
				state: null
			}, t.set(n, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			default: throw Error(i(444, e));
		}
	}
	function Pm(e) {
		return "href=\"" + tn(e) + "\"";
	}
	function Fm(e) {
		return "link[rel=\"stylesheet\"][" + e + "]";
	}
	function Im(e) {
		return D({}, e, {
			"data-precedence": e.precedence,
			precedence: null
		});
	}
	function Lm(e, t, n, r) {
		if (t = e.querySelector("link[rel=\"preload\"][as=\"style\"][" + t + "]")) {
			if (!0 !== t[kt]) {
				r.loading = 1;
				return;
			}
		} else t = e.createElement("link"), t[kt] = !0, t.onload = t.onerror = It.bind(null, t), np(t, "link", n), Ft(t), e.head.appendChild(t);
		r.preload = t, t.addEventListener("load", function() {
			return r.loading |= 1;
		}), t.addEventListener("error", function() {
			return r.loading |= 2;
		});
	}
	function Rm(e) {
		return "[src=\"" + tn(e) + "\"]";
	}
	function zm(e) {
		return "script[async]" + e;
	}
	function Bm(e, t, n) {
		if (t.count++, t.instance === null) switch (t.type) {
			case "style":
				var r = e.querySelector("style[data-href~=\"" + tn(n.href) + "\"]");
				if (r) return t.instance = r, Ft(r), r;
				var a = D({}, n, {
					"data-href": n.href,
					"data-precedence": n.precedence,
					href: null,
					precedence: null
				});
				return r = (e.ownerDocument || e).createElement("style"), Ft(r), np(r, "style", a), Vm(r, n.precedence, e), t.instance = r;
			case "stylesheet":
				a = Pm(n.href);
				var o = e.querySelector(Fm(a));
				if (o) return t.state.loading |= 4, t.instance = o, Ft(o), o;
				r = Im(n), (a = vm.get(a)) && Hm(r, a), o = (e.ownerDocument || e).createElement("link"), Ft(o);
				var s = o;
				return s._p = new Promise(function(e, t) {
					s.onload = e, s.onerror = t;
				}), np(o, "link", r), t.state.loading |= 4, Vm(o, n.precedence, e), t.instance = o;
			case "script": return o = Rm(n.src), (a = e.querySelector(zm(o))) ? (t.instance = a, Ft(a), a) : (r = n, (a = vm.get(o)) && (r = D({}, n), Um(r, a)), e = e.ownerDocument || e, a = e.createElement("script"), Ft(a), np(a, "link", r), e.head.appendChild(a), t.instance = a);
			case "void": return null;
			default: throw Error(i(443, t.type));
		}
		else t.type === "stylesheet" && !(t.state.loading & 4) && (r = t.instance, t.state.loading |= 4, Vm(r, n.precedence, e));
		return t.instance;
	}
	function Vm(e, t, n) {
		for (var r = n.querySelectorAll("link[rel=\"stylesheet\"][data-precedence],style[data-precedence]"), i = r.length ? r[r.length - 1] : null, a = i, o = 0; o < r.length; o++) {
			var s = r[o];
			if (s.dataset.precedence === t) a = s;
			else if (a !== i) break;
		}
		a ? a.parentNode.insertBefore(e, a.nextSibling) : (t = n.nodeType === 9 ? n.head : n, t.insertBefore(e, t.firstChild));
	}
	function Hm(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.title ??= t.title;
	}
	function Um(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.integrity ??= t.integrity;
	}
	var Wm = null;
	function Gm(e, t, n) {
		if (Wm === null) {
			var r = /* @__PURE__ */ new Map(), i = Wm = /* @__PURE__ */ new Map();
			i.set(n, r);
		} else i = Wm, r = i.get(n), r || (r = /* @__PURE__ */ new Map(), i.set(n, r));
		if (r.has(e)) return r;
		for (r.set(e, null), n = n.getElementsByTagName(e), i = 0; i < n.length; i++) {
			var a = n[i];
			if (!(a[Ot] || a[xt] || e === "link" && a.getAttribute("rel") === "stylesheet") && a.namespaceURI !== "http://www.w3.org/2000/svg") {
				var o = a.getAttribute(t) || "";
				o = e + o;
				var s = r.get(o);
				s ? s.push(a) : r.set(o, [a]);
			}
		}
		return r;
	}
	function Km(e, t, n) {
		e = e.ownerDocument || e, e.head.insertBefore(n, t === "title" ? e.querySelector("head > title") : null);
	}
	function qm(e, t, n) {
		if (n === 1 || t.itemProp != null) return !1;
		switch (e) {
			case "meta":
			case "title": return !0;
			case "style":
				if (typeof t.precedence != "string" || typeof t.href != "string" || t.href === "") break;
				return !0;
			case "link":
				if (typeof t.rel != "string" || typeof t.href != "string" || t.href === "" || t.onLoad || t.onError) break;
				return t.rel !== "stylesheet" || (e = t.disabled, typeof t.precedence == "string" && e == null);
			case "script": if (t.async && typeof t.async != "function" && typeof t.async != "symbol" && !t.onLoad && !t.onError && t.src && typeof t.src == "string") return !0;
		}
		return !1;
	}
	function Jm(e, t) {
		return e === "img" && t.src != null && t.src !== "" && t.onLoad == null && t.loading !== "lazy";
	}
	function Ym(e) {
		return !(e.type === "stylesheet" && !(e.state.loading & 3));
	}
	function Xm(e) {
		return (e.width || 100) * (e.height || 100) * (typeof devicePixelRatio == "number" ? devicePixelRatio : 1) * .25;
	}
	function Zm(e, t) {
		typeof t.decode == "function" && (e.imgCount++, t.complete || (e.imgBytes += Xm(t), e.suspenseyImages.push(t)), e = rh.bind(e), t.decode().then(e, e));
	}
	function Qm(e, t, n, r) {
		if (n.type === "stylesheet" && (typeof r.media != "string" || !1 !== matchMedia(r.media).matches) && !(n.state.loading & 4)) {
			if (n.instance === null) {
				var i = Pm(r.href), a = t.querySelector(Fm(i));
				if (a) {
					t = a._p, typeof t == "object" && t && typeof t.then == "function" && (e.count++, e = nh.bind(e), t.then(e, e)), n.state.loading |= 4, n.instance = a, Ft(a);
					return;
				}
				a = t.ownerDocument || t, r = Im(r), (i = vm.get(i)) && Hm(r, i), a = a.createElement("link"), Ft(a);
				var o = a;
				o._p = new Promise(function(e, t) {
					o.onload = e, o.onerror = t;
				}), np(a, "link", r), n.instance = a;
			}
			e.stylesheets === null && (e.stylesheets = /* @__PURE__ */ new Map()), e.stylesheets.set(n, t), (t = n.state.preload) && !(n.state.loading & 3) && (e.count++, n = nh.bind(e), t.addEventListener("load", n), t.addEventListener("error", n));
		}
	}
	var $m = 0;
	function eh(e, t) {
		return e.stylesheets && e.count === 0 && ah(e, e.stylesheets), 0 < e.count || 0 < e.imgCount ? function(n) {
			var r = setTimeout(function() {
				if (e.stylesheets && ah(e, e.stylesheets), e.unsuspend) {
					var t = e.unsuspend;
					e.unsuspend = null, t();
				}
			}, 6e4 + t);
			0 < e.imgBytes && $m === 0 && ($m = 62500 * op());
			var i = setTimeout(function() {
				if (e.waitingForImages = !1, e.count === 0 && (e.stylesheets && ah(e, e.stylesheets), e.unsuspend)) {
					var t = e.unsuspend;
					e.unsuspend = null, t();
				}
			}, (e.imgBytes > $m ? 50 : 800) + t);
			return e.unsuspend = n, function() {
				e.unsuspend = null, clearTimeout(r), clearTimeout(i);
			};
		} : null;
	}
	function th(e) {
		if (e.count === 0 && (e.imgCount === 0 || !e.waitingForImages)) {
			if (e.stylesheets) ah(e, e.stylesheets);
			else if (e.unsuspend) {
				var t = e.unsuspend;
				e.unsuspend = null, t();
			}
		}
	}
	function nh() {
		this.count--, th(this);
	}
	function rh() {
		this.imgCount--, th(this);
	}
	var ih = null;
	function ah(e, t) {
		e.stylesheets = null, e.unsuspend !== null && (e.count++, ih = /* @__PURE__ */ new Map(), t.forEach(oh, e), ih = null, nh.call(e));
	}
	function oh(e, t) {
		if (!(t.state.loading & 4)) {
			var n = ih.get(e);
			if (n) var r = n.get(null);
			else {
				n = /* @__PURE__ */ new Map(), ih.set(e, n);
				for (var i = e.querySelectorAll("link[data-precedence],style[data-precedence]"), a = 0; a < i.length; a++) {
					var o = i[a];
					(o.nodeName === "LINK" || o.getAttribute("media") !== "not all") && (n.set(o.dataset.precedence, o), r = o);
				}
				r && n.set(null, r);
			}
			i = t.instance, o = i.getAttribute("data-precedence"), a = n.get(o) || r, a === r && n.set(null, i), n.set(o, i), this.count++, r = nh.bind(this), i.addEventListener("load", r), i.addEventListener("error", r), a ? a.parentNode.insertBefore(i, a.nextSibling) : (e = e.nodeType === 9 ? e.head : e, e.insertBefore(i, e.firstChild)), t.state.loading |= 4;
		}
	}
	var sh = {
		$$typeof: P,
		Provider: null,
		Consumer: null,
		_currentValue: he,
		_currentValue2: he,
		_threadCount: 0
	};
	function ch(e, t, n, r, i, a, o, s, c) {
		this.tag = 1, this.containerInfo = e, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = ut(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = ut(0), this.hiddenUpdates = ut(null), this.identifierPrefix = r, this.onUncaughtError = i, this.onCaughtError = a, this.onRecoverableError = o, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = c, this.transitionTypes = null, this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function lh(e, t, n, r, i, a, o, s, c, l, u, d) {
		return e = new ch(e, t, n, o, c, l, u, d, s), t = 1, !0 === a && (t |= 24), a = ji(3, null, null, t), e.current = a, a.stateNode = e, t = Aa(), t.refCount++, e.pooledCache = t, t.refCount++, a.memoizedState = {
			element: r,
			isDehydrated: n,
			cache: t
		}, po(a), e;
	}
	function uh(e) {
		return e ? (e = ki, e) : ki;
	}
	function dh(e, t, n, r, i, a) {
		i = uh(i), r.context === null ? r.context = i : r.pendingContext = i, r = ho(t), r.payload = { element: n }, a = a === void 0 ? null : a, a !== null && (r.callback = a), n = go(e, r, t), n !== null && (Pd(n, e, t), _o(n, e, t));
	}
	function fh(e, t) {
		if (e = e.memoizedState, e !== null && e.dehydrated !== null) {
			var n = e.retryLane;
			e.retryLane = n !== 0 && n < t ? n : t;
		}
	}
	function ph(e, t) {
		fh(e, t), (e = e.alternate) && fh(e, t);
	}
	function mh(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = Ei(e, 67108864);
			t !== null && Pd(t, e, 67108864), ph(e, 67108864);
		}
	}
	function hh(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = jd();
			t = gt(t);
			var n = Ei(e, t);
			n !== null && Pd(n, e, t), ph(e, t);
		}
	}
	var gh = !0;
	function _h(e, t, n, r) {
		var i = I.T;
		I.T = null;
		var a = L.p;
		try {
			L.p = 2, yh(e, t, n, r);
		} finally {
			L.p = a, I.T = i;
		}
	}
	function vh(e, t, n, r) {
		var i = I.T;
		I.T = null;
		var a = L.p;
		try {
			L.p = 8, yh(e, t, n, r);
		} finally {
			L.p = a, I.T = i;
		}
	}
	function yh(e, t, n, r) {
		if (gh) {
			var i = bh(r);
			if (i === null) Kf(e, t, r, xh, n), Mh(e, r);
			else if (Ph(i, e, t, n, r)) r.stopPropagation();
			else if (Mh(e, r), t & 4 && -1 < jh.indexOf(e)) {
				for (; i !== null;) {
					var a = Mt(i);
					if (a !== null) switch (a.tag) {
						case 3:
							if (a = a.stateNode, a.current.memoizedState.isDehydrated) {
								var o = it(a.pendingLanes);
								if (o !== 0) {
									var s = a;
									for (s.pendingLanes |= 2, s.entangledLanes |= 2; o;) {
										var c = 1 << 31 - Ze(o);
										s.entanglements[1] |= c, o &= ~c;
									}
									Ef(a), !(K & 6) && (gd = ze() + 500, Df(0, !1));
								}
							}
							break;
						case 31:
						case 13: s = Ei(a, 2), s !== null && Pd(s, a, 2), zd(), ph(a, 2);
					}
					if (a = bh(r), a === null && Kf(e, t, r, xh, n), a === i) break;
					i = a;
				}
				i !== null && r.stopPropagation();
			} else Kf(e, t, r, null, n);
		}
	}
	function bh(e) {
		return e = yn(e), Sh(e);
	}
	var xh = null;
	function Sh(e) {
		if (xh = null, e = jt(e), e !== null) {
			var t = o(e);
			if (t === null) e = null;
			else {
				var n = t.tag;
				if (n === 13) {
					if (e = s(t), e !== null) return e;
					e = null;
				} else if (n === 31) {
					if (e = c(t), e !== null) return e;
					e = null;
				} else if (n === 3) {
					if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
					e = null;
				} else t !== e && (e = null);
			}
		}
		return xh = e, null;
	}
	function Ch(e) {
		switch (e) {
			case "beforetoggle":
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "seeked":
			case "submit":
			case "toggle":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "fullscreenerror":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 2;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "resize":
			case "scroll":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 8;
			case "message": switch (Be()) {
				case Ve: return 2;
				case He: return 8;
				case Ue:
				case We: return 32;
				case Ge: return 268435456;
				default: return 32;
			}
			default: return 32;
		}
	}
	var wh = !1, Th = null, Eh = null, Dh = null, Oh = /* @__PURE__ */ new Map(), kh = /* @__PURE__ */ new Map(), Ah = [], jh = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
	function Mh(e, t) {
		switch (e) {
			case "focusin":
			case "focusout":
				Th = null;
				break;
			case "dragenter":
			case "dragleave":
				Eh = null;
				break;
			case "mouseover":
			case "mouseout":
				Dh = null;
				break;
			case "pointerover":
			case "pointerout":
				Oh.delete(t.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": kh.delete(t.pointerId);
		}
	}
	function Nh(e, t, n, r, i, a) {
		return e === null || e.nativeEvent !== a ? (e = {
			blockedOn: t,
			domEventName: n,
			eventSystemFlags: r,
			nativeEvent: a,
			targetContainers: [i]
		}, t !== null && (t = Mt(t), t !== null && mh(t)), e) : (e.eventSystemFlags |= r, t = e.targetContainers, i !== null && t.indexOf(i) === -1 && t.push(i), e);
	}
	function Ph(e, t, n, r, i) {
		switch (t) {
			case "focusin": return Th = Nh(Th, e, t, n, r, i), !0;
			case "dragenter": return Eh = Nh(Eh, e, t, n, r, i), !0;
			case "mouseover": return Dh = Nh(Dh, e, t, n, r, i), !0;
			case "pointerover":
				var a = i.pointerId;
				return Oh.set(a, Nh(Oh.get(a) || null, e, t, n, r, i)), !0;
			case "gotpointercapture": return a = i.pointerId, kh.set(a, Nh(kh.get(a) || null, e, t, n, r, i)), !0;
		}
		return !1;
	}
	function Fh(e) {
		var t = jt(e.target);
		if (t !== null) {
			var n = o(t);
			if (n !== null) {
				if (t = n.tag, t === 13) {
					if (t = s(n), t !== null) {
						e.blockedOn = t, yt(e.priority, function() {
							hh(n);
						});
						return;
					}
				} else if (t === 31) {
					if (t = c(n), t !== null) {
						e.blockedOn = t, yt(e.priority, function() {
							hh(n);
						});
						return;
					}
				} else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
					e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
					return;
				}
			}
		}
		e.blockedOn = null;
	}
	function Ih(e) {
		if (e.blockedOn !== null) return !1;
		for (var t = e.targetContainers; 0 < t.length;) {
			var n = bh(e.nativeEvent);
			if (n === null) {
				n = e.nativeEvent;
				var r = new n.constructor(n.type, n);
				vn = r, n.target.dispatchEvent(r), vn = null;
			} else return t = Mt(n), t !== null && mh(t), e.blockedOn = n, !1;
			t.shift();
		}
		return !0;
	}
	function Lh(e, t, n) {
		Ih(e) && n.delete(t);
	}
	function Rh() {
		wh = !1, Th !== null && Ih(Th) && (Th = null), Eh !== null && Ih(Eh) && (Eh = null), Dh !== null && Ih(Dh) && (Dh = null), Oh.forEach(Lh), kh.forEach(Lh);
	}
	function zh(e, n) {
		e.blockedOn === n && (e.blockedOn = null, wh || (wh = !0, t.unstable_scheduleCallback(t.unstable_NormalPriority, Rh)));
	}
	var Bh = null;
	function Vh(e) {
		Bh !== e && (Bh = e, t.unstable_scheduleCallback(t.unstable_NormalPriority, function() {
			Bh === e && (Bh = null);
			for (var t = 0; t < e.length; t += 3) {
				var n = e[t], r = e[t + 1], i = e[t + 2];
				if (typeof r != "function") {
					if (Sh(r || n) === null) continue;
					break;
				}
				var a = Mt(n);
				a !== null && (e.splice(t, 3), t -= 3, $s(a, {
					pending: !0,
					data: i,
					method: n.method,
					action: r
				}, r, i));
			}
		}));
	}
	function Hh(e) {
		function t(t) {
			return zh(t, e);
		}
		Th !== null && zh(Th, e), Eh !== null && zh(Eh, e), Dh !== null && zh(Dh, e), Oh.forEach(t), kh.forEach(t);
		for (var n = 0; n < Ah.length; n++) {
			var r = Ah[n];
			r.blockedOn === e && (r.blockedOn = null);
		}
		for (; 0 < Ah.length && (n = Ah[0], n.blockedOn === null);) Fh(n), n.blockedOn === null && Ah.shift();
		if (n = (e.ownerDocument || e).$$reactFormReplay, n != null) for (r = 0; r < n.length; r += 3) {
			var i = n[r], a = n[r + 1], o = i[St] || null;
			if (typeof a == "function") o || Vh(n);
			else if (o) {
				var s = null;
				if (a && a.hasAttribute("formAction")) {
					if (i = a, o = a[St] || null) s = o.formAction;
					else if (Sh(i) !== null) continue;
				} else s = o.action;
				typeof s == "function" ? n[r + 1] = s : (n.splice(r, 3), r -= 3), Vh(n);
			}
		}
	}
	function Uh() {
		function e(e) {
			e.canIntercept && e.info === "react-transition" && e.intercept({
				handler: function() {
					return new Promise(function(e) {
						return i = e;
					});
				},
				focusReset: "manual",
				scroll: "manual"
			});
		}
		function t() {
			i !== null && (i(), i = null), r || setTimeout(n, 20);
		}
		function n() {
			if (!r && !navigation.transition) {
				var e = navigation.currentEntry;
				e && e.url != null && navigation.navigate(e.url, {
					state: e.getState(),
					info: "react-transition",
					history: "replace"
				});
			}
		}
		if (typeof navigation == "object") {
			var r = !1, i = null;
			return navigation.addEventListener("navigate", e), navigation.addEventListener("navigatesuccess", t), navigation.addEventListener("navigateerror", t), setTimeout(n, 100), function() {
				r = !0, navigation.removeEventListener("navigate", e), navigation.removeEventListener("navigatesuccess", t), navigation.removeEventListener("navigateerror", t), i !== null && (i(), i = null);
			};
		}
	}
	function Wh(e) {
		this._internalRoot = e;
	}
	Gh.prototype.render = Wh.prototype.render = function(e) {
		var t = this._internalRoot;
		if (t === null) throw Error(i(409));
		dh(t.current, jd(), e, t, null, null);
	}, Gh.prototype.unmount = Wh.prototype.unmount = function() {
		var e = this._internalRoot;
		if (e !== null) {
			this._internalRoot = null;
			var t = e.containerInfo;
			dh(e.current, 2, null, e, null, null), zd(), t[Ct] = null;
		}
	};
	function Gh(e) {
		this._internalRoot = e;
	}
	Gh.prototype.unstable_scheduleHydration = function(e) {
		if (e) {
			var t = vt();
			e = {
				blockedOn: null,
				target: e,
				priority: t
			};
			for (var n = 0; n < Ah.length && t !== 0 && t < Ah[n].priority; n++);
			Ah.splice(n, 0, e), n === 0 && Fh(e);
		}
	};
	var Kh = n.version;
	if (Kh !== "19.3.1") throw Error(i(527, Kh, "19.3.1"));
	L.findDOMNode = function(e) {
		var t = e._reactInternals;
		if (t === void 0) throw typeof e.render == "function" ? Error(i(188)) : (e = Object.keys(e).join(","), Error(i(268, e)));
		return e = d(t), e = e === null ? null : p(e), e = e === null ? null : e.stateNode, e;
	};
	var qh = {
		bundleType: 0,
		version: "19.3.1",
		rendererPackageName: "react-dom",
		currentDispatcherRef: I,
		reconcilerVersion: "19.3.1"
	};
	if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
		var Jh = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!Jh.isDisabled && Jh.supportsFiber) try {
			Je = Jh.inject(qh), Ye = Jh;
		} catch {}
	}
	e.createRoot = function(e, t) {
		if (!a(e)) throw Error(i(299));
		var n = !1, r = "", o = Sc, s = Cc, c = wc;
		return t != null && (!0 === t.unstable_strictMode && (n = !0), t.identifierPrefix !== void 0 && (r = t.identifierPrefix), t.onUncaughtError !== void 0 && (o = t.onUncaughtError), t.onCaughtError !== void 0 && (s = t.onCaughtError), t.onRecoverableError !== void 0 && (c = t.onRecoverableError)), t = lh(e, 1, !1, null, null, n, r, null, o, s, c, Uh), e[Ct] = t.current, Wf(e), new Wh(t);
	};
})), g = /* @__PURE__ */ o(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = h();
})), _ = /* @__PURE__ */ c(u(), 1), v = g();
function y(e, t) {
	if (Object.is(e, t)) return !0;
	if (!e || !t || typeof e != "object" || typeof t != "object") return !1;
	if (Array.isArray(e) || Array.isArray(t)) {
		if (!Array.isArray(e) || !Array.isArray(t) || e.length !== t.length) return !1;
		for (let n = 0; n < e.length; n += 1) if (!Object.is(e[n], t[n])) return !1;
		return !0;
	}
	let n = Object.keys(e), r = Object.keys(t);
	if (n.length !== r.length) return !1;
	for (let r = 0; r < n.length; r += 1) {
		let i = n[r];
		if (!Object.hasOwn(t, i) || !Object.is(e[i], t[i])) return !1;
	}
	return !0;
}
var b = /* @__PURE__ */ new Set([
	"queued",
	"running",
	"waiting"
]);
function x(e, t, { allowAny: n = !1 } = {}) {
	let r = String(t || "");
	return !n && !r ? null : (Array.isArray(e) ? e : []).find((e) => e && e.role === "orchestrator" && String(e.jobKind || "work") !== "skill_outjob" && b.has(e.state) && (n || e.sessionId === r)) || null;
}
function S({ itemCount: e = 0, itemHeight: t = 44, scrollTop: n = 0, viewportHeight: r = 320, overscan: i = 4, threshold: a = 40 } = {}) {
	let o = Math.max(0, Number(e) || 0), s = Math.max(16, Number(t) || 44);
	if (o === 0) return {
		virtualized: !1,
		startIndex: 0,
		endIndex: 0,
		topPx: 0,
		bottomPx: 0
	};
	if (o <= a) return {
		virtualized: !1,
		startIndex: 0,
		endIndex: o,
		topPx: 0,
		bottomPx: 0
	};
	let c = Math.max(s, Number(r) || 320), l = Math.max(0, Number(n) || 0), u = Math.floor(l / s) - i, d = Math.ceil((l + c) / s) + i, f = Math.max(0, Math.min(o - 1, u)), p = Math.max(f + 1, Math.min(o, d));
	return {
		virtualized: !0,
		startIndex: f,
		endIndex: p,
		topPx: f * s,
		bottomPx: Math.max(0, (o - p) * s)
	};
}
// factory/web/useStoreSelector.js
function C(e, t, n = y) {
	let r = (0, _.useRef)({
		initialized: !1,
		value: void 0
	}), i = () => {
		let i = t(e.getState());
		return r.current.initialized && n(r.current.value, i) ? r.current.value : (r.current = {
			initialized: !0,
			value: i
		}, i);
	};
	return (0, _.useSyncExternalStore)(e.subscribe, i, i);
}
// factory/ui/core.js
var w = (e) => document.getElementById(e), T = (e) => String(e ?? "").replace(/[&<>"']/g, (e) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
})[e]), E = 2400, D = 45, O = 60;
function k(e) {
	return Math.max(E, String(e).length * D);
}
function A(e, { severity: t = "info" } = {}) {
	let n = w("toast"), r = String(e ?? "");
	return !n || !r || (n.setAttribute?.("role", t === "error" ? "alert" : "status"), n.setAttribute?.("aria-live", t === "error" ? "assertive" : "polite"), n.setAttribute?.("data-severity", t), n.textContent === r ? (n.textContent = "", clearTimeout(A.repeatTimer), A.repeatTimer = setTimeout(() => {
		n.textContent = r;
	}, O)) : (clearTimeout(A.repeatTimer), A.repeatTimer = null, n.textContent = r), n.classList.add("show"), clearTimeout(A.timer), A.timer = setTimeout(() => n.classList.remove("show"), k(r))), r;
}
var j = {
	400: "Eingabe prüfen",
	401: "Token setzen (FACTORY_TOKEN)",
	403: "Token oder erlaubte Origin prüfen (FACTORY_TOKEN, FACTORY_EXTRA_ORIGINS)",
	404: "ID oder Route prüfen",
	409: "Zustand neu laden, dann erneut versuchen",
	413: "Eingabe verkleinern",
	429: "kurz warten, dann erneut versuchen"
}, ee = {
	forbidden: "Token oder erlaubte Origin prüfen (FACTORY_TOKEN, FACTORY_EXTRA_ORIGINS)",
	not_found: "ID oder Route prüfen",
	unknown_role: "Rolle aus /api/roles wählen",
	session_required: "Session anlegen oder auswählen",
	session_closed: "andere Session wählen",
	too_large: "Eingabe verkleinern",
	patch_disabled: "Patch-Schnittstelle ist deaktiviert"
};
function M(e, t, n) {
	return n ? `Feld "${n}" korrigieren` : ee[t] || j[e] || (e >= 500 ? "erneut versuchen; sonst Log prüfen" : "");
}
function N(e, { status: t = 0, code: n = null, feld: r = null, nextAction: i = "" } = {}) {
	let a = Error(e);
	return a.status = t, a.code = n, a.feld = r, a.nextAction = i || M(t, n, r), a;
}
async function P(e, t) {
	let n;
	try {
		n = await fetch(e, t);
	} catch {
		throw N("Server nicht erreichbar", { nextAction: "Daemon starten oder Verbindung prüfen" });
	}
	let r = await n.json().catch(() => ({}));
	if (!n.ok) throw N(r.error || "HTTP " + n.status, {
		status: n.status,
		code: r.code || "http_" + n.status,
		feld: r.feld || null,
		nextAction: r.nextAction || ""
	});
	return r;
}
function F(e, t = "") {
	let n = (t ? t + ": " : "") + (e?.message || "Unbekannter Fehler"), r = e?.feld ? " [Feld: " + e.feld + "]" : "", i = e?.nextAction ? " — " + e.nextAction : "", a = n + r + i;
	return A(a, { severity: "error" }), a;
}
// factory/ui/cast.js
var te = Object.freeze([
	{
		id: "shinon",
		role: "orchestrator",
		name: "Shinon",
		accent: "#6ef7c8",
		perspective: "Die Orchestratorin"
	},
	{
		id: "vannon",
		role: "main",
		name: "Vannon",
		accent: "#ffae82",
		perspective: "Der Solo Developer"
	},
	{
		id: "lhytaria",
		role: "editor",
		name: "Lhytaria",
		accent: "#c29bff",
		perspective: "Die Edit-Expertin"
	},
	{
		id: "lillith",
		role: "evil-twin",
		name: "Lillith",
		accent: "#ff5cae",
		perspective: "The Evil Rein"
	},
	{
		id: "jenova",
		role: "crosscheck",
		name: "Jenova",
		accent: "#78c8ff",
		perspective: "Der Crosschecker"
	}
]), ne = Object.freeze({
	orchestrator: "shinon",
	main: "vannon",
	editor: "lhytaria",
	"evil-twin": "lillith",
	crosscheck: "jenova",
	"department-manager": "department-manager",
	"team-lead": "team-lead",
	thinker: "thinker",
	atomizer: "atomizer",
	"static-analyst": "static-analyst",
	"test-agent": "test-agent",
	"code-searcher": "code-searcher",
	"code-researcher": "code-researcher",
	basher: "basher",
	compress: "compress",
	distill: "distill",
	"export-mapper": "export-mapper",
	"file-picker": "file-picker",
	"function-mapper": "function-mapper",
	gate: "gate",
	harden: "harden",
	harvest: "harvest",
	kontext: "kontext",
	"post-commit": "post-commit",
	preflight: "preflight",
	publish: "publish",
	reason: "reason",
	"red-team": "red-team",
	synthesize: "synthesize"
}), re = Object.freeze([
	...te.map((e) => e.id),
	...Object.entries(ne).filter(([, e]) => !te.some((t) => t.id === e)).map(([, e]) => e),
	"runner"
]);
Object.freeze({
	shinon: {
		archetype: "Sukkubus-Orchestratorin",
		marks: [
			"Elfenbeinhörner",
			"gefaltete Fledermausflügel",
			"grüne Dirigierfäden"
		]
	},
	vannon: {
		archetype: "Schmiedemeister",
		marks: [
			"rußiges Stirnband",
			"Schutzbrille im Haar",
			"Hammer mit Funken"
		]
	},
	lhytaria: {
		archetype: "Uhrwerk-Androidin",
		marks: [
			"Segmentnähte im Porzellangesicht",
			"Messingzahnrad an der Schläfe",
			"silberne Pinzette"
		]
	},
	lillith: {
		archetype: "Teufelsmädchen",
		marks: [
			"zwei rote Hörner",
			"Spatenschwanz",
			"einzelner Fangzahn"
		]
	},
	jenova: {
		archetype: "Dunkelelfe",
		marks: [
			"aschgraue Haut",
			"spitze Ohren",
			"Monokel an der Kette"
		]
	},
	"department-manager": {
		archetype: "Drachenblut-Quartiermeisterin",
		marks: [
			"Drachenschuppen-Schulter",
			"bernsteinfarbene Augen",
			"Buch am Gürtel"
		]
	},
	"team-lead": {
		archetype: "Zwergen-Feldwebel",
		marks: [
			"Kupferbart mit Ringen",
			"Signalpfeife im Mundwinkel",
			"eiserner Halsreif"
		]
	},
	thinker: {
		archetype: "Orakel",
		marks: [
			"milchige Augen",
			"Mondsichel-Reif",
			"schwebende Tintentropfen"
		]
	},
	atomizer: {
		archetype: "Alchemistin",
		marks: [
			"Messingbrille mit grünen Gläsern",
			"Brandnarbe an der Schläfe",
			"Glasretorte"
		]
	},
	"static-analyst": {
		archetype: "Runenleserin",
		marks: [
			"Runen auf der Wange",
			"Kette aus Rechenpfennigen",
			"schwerer Foliant"
		]
	},
	"test-agent": {
		archetype: "Golem-Tüftlerin",
		marks: [
			"Lehmgolem auf der Schulter",
			"Meißel in der Hand",
			"geflickte Schürze"
		]
	},
	"code-searcher": {
		archetype: "Spurenleserin",
		marks: [
			"Federkapuze",
			"Narbe über der Nase",
			"Messingfernrohr"
		]
	},
	"code-researcher": {
		archetype: "Archivmagier",
		marks: [
			"Halbmondbrille",
			"Eule auf der Schulter",
			"Tintenfinger"
		]
	},
	basher: {
		archetype: "Ork-Schmied",
		marks: [
			"Stoßzähne",
			"graugrüne Haut",
			"Eisenkette"
		]
	},
	compress: {
		archetype: "Gargoyle",
		marks: [
			"einzelnes Stirnhorn",
			"grün glühende Steinrisse",
			"gefaltete Steinflügel"
		]
	},
	distill: {
		archetype: "Hexe",
		marks: [
			"Spitzhut mit Amuletten",
			"schwarze Katze",
			"Kupferkessel"
		]
	},
	"export-mapper": {
		archetype: "Kartograf",
		marks: [
			"Sternkarte",
			"Messingsextant",
			"Narbe an der Braue"
		]
	},
	"file-picker": {
		archetype: "Schlüsselmeisterin",
		marks: [
			"Rabenfederumhang",
			"Schlüsselring",
			"weiße Haarsträhne"
		]
	},
	"function-mapper": {
		archetype: "Spinnmagierin",
		marks: [
			"Mottenflügel hinter den Ohren",
			"Silberfäden",
			"Nadel am Gürtel"
		]
	},
	gate: {
		archetype: "Torwächter-Troll",
		marks: [
			"moosgrüne Steinhaut",
			"übergroßer Tor-Schlüssel",
			"Handlaterne"
		]
	},
	harden: {
		archetype: "Walküre",
		marks: [
			"geflügelter Helm",
			"blonder Zopf",
			"Rundschild auf dem Rücken"
		]
	},
	harvest: {
		archetype: "Druidin",
		marks: [
			"Hirschgeweih",
			"Moosumhang",
			"Schale mit leuchtenden Samen"
		]
	},
	kontext: {
		archetype: "Sphinx",
		marks: [
			"Löwenohren",
			"Federkranz",
			"Schriftrolle"
		]
	},
	"post-commit": {
		archetype: "Zeitmönch",
		marks: [
			"Uhr-Tätowierung am Kopf",
			"Sanduhr am Hals",
			"Zahnrad-Rosenkranz"
		]
	},
	preflight: {
		archetype: "Greifenreiterin",
		marks: [
			"Feder-Schulterplatte",
			"Fliegerbrille",
			"Windnarbe"
		]
	},
	publish: {
		archetype: "Herold",
		marks: [
			"Federhut",
			"Messingtrompete",
			"Wappenrock mit grünem Zeichen"
		]
	},
	reason: {
		archetype: "Vampirgelehrter",
		marks: [
			"hoher Stehkragen",
			"blasse Haut",
			"Kelch mit dunklem Rot"
		]
	},
	"red-team": {
		archetype: "Schattenassassine",
		marks: [
			"rote Halbmaske",
			"zwei Dolche",
			"zerrissener roter Schal"
		]
	},
	synthesize: {
		archetype: "Chimärenbeschwörerin",
		marks: [
			"verschiedenfarbige Augen",
			"zwei schwebende Leuchtkugeln",
			"genähter Lederkragen"
		]
	},
	runner: {
		archetype: "Kobold-Bote",
		marks: [
			"große Fledermausohren",
			"Ledertasche über der Brust",
			"geschuppte Unterarme"
		]
	}
});
var ie = Object.freeze({
	orchestrator: "#6ef7c8",
	main: "#ffae82",
	editor: "#c29bff",
	"evil-twin": "#ff5cae",
	crosscheck: "#78c8ff",
	"department-manager": "#a58cff",
	"team-lead": "#ff9d6e",
	thinker: "#7fb2ff",
	atomizer: "#ff9ec4",
	"static-analyst": "#a8e6cf",
	"test-agent": "#ffc9a8",
	"code-searcher": "#8ae0a8",
	"code-researcher": "#e8c79a",
	basher: "#d98c6a",
	compress: "#b9c6d8",
	distill: "#e0a95e",
	"export-mapper": "#8f9cff",
	"file-picker": "#d8b46a",
	"function-mapper": "#6ad4e0",
	gate: "#e06a5e",
	harden: "#a9b4c2",
	harvest: "#9fd66a",
	kontext: "#b08ae0",
	"post-commit": "#c9a77a",
	preflight: "#e0d06a",
	publish: "#7aa8e0",
	reason: "#b79ae0",
	"red-team": "#ff7a6e",
	synthesize: "#6ae0c0",
	runner: "#c9b8a0"
}), ae = Object.freeze({
	orchestrator: "Kuro",
	"department-manager": "Aoi",
	"team-lead": "Ren",
	thinker: "Sora",
	atomizer: "Mio",
	editor: "Yui",
	crosscheck: "Nao",
	"static-analyst": "Hana",
	"test-agent": "Rin"
}), oe = Object.freeze([
	"orchestrator",
	"department-manager",
	"team-lead",
	"thinker",
	"atomizer",
	"editor",
	"crosscheck",
	"static-analyst",
	"test-agent"
].map((e) => ({
	role: e,
	name: ae[e],
	accent: ie[e],
	portrait: ue(ne[e])
})));
new Map(oe.map((e, t) => [e.role, t]));
var se = 12;
function ce(e) {
	let t = String(e ?? ""), n = 0;
	for (let e of t) n = n * 31 + e.charCodeAt(0) >>> 0;
	return n;
}
function le(e) {
	let t = String(e || "");
	return ne[t] || re[ce(t) % re.length];
}
function ue(e) {
	return "/ui/agent-" + (re.includes(e) ? e : "runner") + ".png";
}
function de(e) {
	return ue(le(e));
}
function fe(e) {
	let t = String(e || "");
	return ie[t] || [
		"#6ef7c8",
		"#c29bff",
		"#ffae82",
		"#78c8ff",
		"#ff9ec4",
		"#a8e6cf",
		"#ffe08a",
		"#d8b4ff",
		"#ffc9a8",
		"#8ae0a8",
		"#b9c6d8",
		"#e0a95e"
	][ce(t) % se];
}
function pe(e) {
	let t = String(e || "");
	return ae[t] || t;
}
function me(e = []) {
	let t = /* @__PURE__ */ new Set(), n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Set(), i = [];
	for (let t of e) {
		let e = typeof t == "string" ? t : String(t?.id ?? ""), n = typeof t == "string" ? "" : String(t?.role ?? "");
		e && !r.has(e) && (r.add(e), i.push({
			id: e,
			role: n
		}));
	}
	i.sort((e, t) => e.id < t.id ? -1 : +(e.id > t.id));
	let a = [];
	for (let e of i) {
		let r = re.indexOf(ne[e.role]);
		r >= 0 && !t.has(r) ? (t.add(r), n.set(e.id, re[r])) : a.push(e);
	}
	let o = re.indexOf("runner");
	for (let e of a) {
		let r = ne[e.role] ? o : ce(e.id) % re.length;
		for (let i = 0; i < re.length; i += 1) {
			let a = (r + i) % re.length;
			if (!t.has(a)) {
				t.add(a), n.set(e.id, re[a]);
				break;
			}
		}
	}
	return n;
}
// factory/ui/format.js
var I = (e) => String(e).padStart(2, "0"), L = () => {
	let e = /* @__PURE__ */ new Date();
	return I(e.getHours()) + ":" + I(e.getMinutes()) + ":" + I(e.getSeconds());
}, he = (e) => {
	if (!e) return "—";
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? e : I(t.getHours()) + ":" + I(t.getMinutes()) + ":" + I(t.getSeconds());
}, ge = (e) => {
	if (!e) return "—";
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? String(e) : `${I(t.getDate())}.${I(t.getMonth() + 1)}.${t.getFullYear()}`;
};
function _e(e = {}, { compact: t = !1 } = {}) {
	let n = e.archivedAt, r = t ? e.purgeAfter : e.expiresAt || e.purgeAfter;
	if (t) {
		let t = e.daysLeft ?? 0;
		return `Archiv ${n ? ge(n) : "?"} · ${r ? `${t} T` : "ohne Frist"}`;
	}
	let i = n ? `Archiviert ${ge(n)}` : "Archivdatum unbekannt", a = r ? `löscht ${ge(r)}` : "keine Löschfrist", o = r && Number.isFinite(Number(e.daysLeft)) ? `${e.daysLeft} T` : "";
	return `${i} · ${a}${o ? ` · ${o}` : ""}`;
}
var ve = (e) => e >= 1e3 ? (e / 1e3).toFixed(e >= 1e4 ? 0 : 1) + "k" : String(e || 0);
function ye(e) {
	if (!e) return "";
	let t = Date.now() - new Date(e).getTime();
	if (!Number.isFinite(t) || t < 0) return "";
	let n = Math.floor(t / 1e3);
	if (n < 60) return n + "s";
	let r = Math.floor(n / 60);
	return r < 60 ? r + "m" : Math.floor(r / 60) + "h";
}
function R(e) {
	if (!e.finishedAt) return ye(e.createdAt);
	let t = new Date(e.finishedAt).getTime() - new Date(e.createdAt).getTime();
	return !Number.isFinite(t) || t < 0 ? "" : t < 1e3 ? Math.round(t) + "ms" : Math.round(t / 1e3) + "s";
}
var be = {
	chat: "Frage senden",
	quick: "Job senden",
	mission: "Mission starten"
};
function xe({ lane: e, live: t = !1 } = {}) {
	return t ? "Nachricht senden" : be[String(e || "")] || "Mission starten";
}
function Se(e) {
	return e === "chat" ? "Kuro antwortet direkt" : e === "quick" ? "Ein einzelner Job" : e === "mission" ? "Startet eine Mission" : "";
}
function Ce(e, t) {
	let n = String(e || "").trim(), r = String(t || "").trim();
	return [n, r ? `Kontext: ${r}` : ""].filter(Boolean).join("\n\n");
}
var we = {
	live: {
		short: "live",
		long: "Verbunden"
	},
	stale: {
		short: "veraltet",
		long: "Veraltet"
	},
	reconnecting: {
		short: "verbinde",
		long: "Verbinde …"
	},
	offline: {
		short: "offline",
		long: "Offline"
	}
};
function Te(e, { short: t = !1 } = {}) {
	let n = String(e || ""), r = we[n];
	return r ? t ? r.short : r.long : n || (t ? "rufe" : "Unbekannt");
}
function Ee(e, t = 96) {
	if (!e) return !0;
	let n = Number(e.scrollHeight) - Number(e.scrollTop) - Number(e.clientHeight);
	return !Number.isFinite(n) || n <= t;
}
function De(e, t) {
	let n = Math.max(0, Number(t) || 0);
	return Math.max(0, Number(e) || 0) + n;
}
function Oe(e) {
	return String(e || "").toLowerCase().split(/\s+/).map((e) => e.trim()).filter(Boolean);
}
function ke(e, t) {
	if (!t || !t.length) return !0;
	let n = String(e || "");
	return t.every((e) => n.includes(e));
}
function Ae(e, t) {
	return e ? "Weniger anzeigen" : `Alle anzeigen · ${t}`;
}
// node_modules/react/cjs/react-jsx-runtime.production.js
var je = /* @__PURE__ */ o(((e) => {
	var t = Symbol.for("react.transitional.element"), n = Symbol.for("react.fragment");
	function r(e, n, r) {
		var i = null;
		if (r !== void 0 && (i = "" + r), n.key !== void 0 && (i = "" + n.key), "key" in n) for (var a in r = {}, n) a !== "key" && (r[a] = n[a]);
		else r = n;
		return n = r.ref, {
			$$typeof: t,
			type: e,
			key: i,
			ref: n === void 0 ? null : n,
			props: r
		};
	}
	e.Fragment = n, e.jsx = r, e.jsxs = r;
})), z = (/* @__PURE__ */ o(((e, t) => {
	t.exports = je();
})))();
function Me(e = {}) {
	let t = (e.runningJobs || (e.running ? [{
		id: e.running,
		role: e.runningRole
	}] : [])).map((e) => ({
		...e,
		role: e.role || "gefährte",
		waiting: !1
	})), n = (e.waitingJobs || []).map((e) => ({
		...e,
		role: (e.role || "gefährte") + " (harrt)",
		waiting: !0
	}));
	return [...t, ...n];
}
function Ne({ store: e }) {
	let { status: t, routing: n, rpmHist: r, connection: i } = C(e, e.selectors.topbar), [a, o] = (0, _.useState)(() => L());
	(0, _.useEffect)(() => {
		let e = setInterval(() => o(L()), 1e3);
		return () => clearInterval(e);
	}, []);
	let s = Me(t), c = n?.keys || [], l = c.reduce((e, t) => e + t.rpm, 0), u = Math.max(1, ...r.length ? r : [1]), d = r.map((e, t) => `${(t * (128 / Math.max(1, r.length - 1))).toFixed(1)},${(26 - e / u * 22).toFixed(1)}`).join(" "), f = i?.state === "offline" ? "dot dead" : s.length ? "dot live" : "dot";
	return /* @__PURE__ */ (0, z.jsxs)("header", {
		className: "top",
		children: [
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "brand",
				children: [
					/* @__PURE__ */ (0, z.jsx)("span", {
						className: f,
						id: "dot",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, z.jsx)("span", {
						className: "word",
						children: "FACTORY"
					}),
					/* @__PURE__ */ (0, z.jsx)("span", {
						className: "sub",
						title: "Gildenhalle",
						children: "Leitstand"
					})
				]
			}),
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "kpistrip",
				children: [
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "metric",
						children: [/* @__PURE__ */ (0, z.jsx)("span", {
							className: "k",
							children: "Wartend"
						}), /* @__PURE__ */ (0, z.jsx)("span", {
							className: "v",
							id: "m-queue",
							children: t?.queue || 0
						})]
					}),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "metric wide",
						children: [/* @__PURE__ */ (0, z.jsx)("span", {
							className: "k",
							children: "Im Werk"
						}), /* @__PURE__ */ (0, z.jsx)("span", {
							className: "v sm",
							id: "m-running",
							children: i?.state === "offline" ? "stille" : s.length ? s.map((e) => `${e.role} · ${String(e.id || "—").slice(-6)}`).join(" · ") : "—"
						})]
					}),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "metric",
						children: [/* @__PURE__ */ (0, z.jsx)("span", {
							className: "k",
							children: "Rufe"
						}), /* @__PURE__ */ (0, z.jsx)("span", {
							className: "v",
							id: "m-pings",
							children: t?.board?.pings || 0
						})]
					}),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "metric rpm",
						children: [/* @__PURE__ */ (0, z.jsx)("span", {
							className: "k",
							title: "Schmiede-Atem",
							children: "Requests/Min"
						}), /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "rpmrow",
							children: [
								/* @__PURE__ */ (0, z.jsx)("div", {
									className: "bars",
									id: "m-bars",
									children: c.length ? c.map((e) => {
										let t = Math.max(0, Math.min(1, e.rpm / Math.max(1, e.learnedLimit))), n = Math.max(3, Math.round(t * 26)), r = e.cooldownMs ? "cool" : t > .7 ? "warm" : "hot";
										return /* @__PURE__ */ (0, z.jsx)("span", {
											className: `bar ${r}`,
											style: { height: `${n}px` },
											title: e.key
										}, e.key);
									}) : /* @__PURE__ */ (0, z.jsx)("span", {
										className: "k",
										children: "keine Schlüssel"
									})
								}),
								/* @__PURE__ */ (0, z.jsx)("span", {
									className: "v sm num",
									id: "m-rpm",
									children: l
								}),
								/* @__PURE__ */ (0, z.jsx)("div", {
									className: "spark",
									children: /* @__PURE__ */ (0, z.jsx)("svg", {
										id: "spark",
										viewBox: "0 0 128 28",
										preserveAspectRatio: "none",
										"aria-hidden": "true",
										children: /* @__PURE__ */ (0, z.jsx)("polyline", { points: d })
									})
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "metric model",
						children: [/* @__PURE__ */ (0, z.jsx)("span", {
							className: "k",
							title: "Stimme",
							children: "Modell"
						}), /* @__PURE__ */ (0, z.jsx)("span", {
							className: "v sm",
							id: "m-model",
							children: t?.modell || "—"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "clock",
				children: [/* @__PURE__ */ (0, z.jsx)("span", {
					className: "conn-badge",
					id: "conn-state",
					"data-state": i?.state || "reconnecting",
					title: i?.error || "",
					children: Te(i?.state, { short: !0 })
				}), /* @__PURE__ */ (0, z.jsx)("span", {
					id: "clock",
					children: a
				})]
			}),
			/* @__PURE__ */ (0, z.jsx)("button", {
				className: "ghost rel",
				id: "release-open",
				type: "button",
				onClick: () => {
					e.openLatestRelease("release-open").catch((t) => e.showToast("Freigaben nicht lesbar: " + t.message));
				},
				children: "Freigaben"
			})
		]
	});
}
// factory/web/GuildPanel.jsx
function Pe(e, t = 78) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n.length > t ? `${n.slice(0, t - 1)}…` : n;
}
function Fe(e) {
	return (e?.skills || []).map((e) => e?.name).filter(Boolean).join(", ");
}
function Ie({ store: e, actorId: t }) {
	let n = C(e, (e) => e.relationByActor?.[t] || null), r = C(e, (e) => !!e.relationLoading?.[t]), i = C(e, (e) => e.relationError?.[t] || "");
	if ((0, _.useEffect)(() => {
		t && e.loadRelation?.(t);
	}, [t, e]), i) return /* @__PURE__ */ (0, z.jsx)("small", {
		className: "sb-guild-relation is-bad",
		children: "Fokus nicht lesbar"
	});
	if (!n) return r ? /* @__PURE__ */ (0, z.jsx)("small", {
		className: "sb-guild-relation",
		children: "Fokus lädt…"
	}) : null;
	let a = n.state;
	if (!a) return null;
	let o = [`Fokus ${Number(a.focus || 0).toFixed(1)}`, `Marker ${Number(a.markers || 0)}`], s = n.rivalry;
	return s && o.push(`Rivale ${s.rivalName} ${s.wins}:${s.losses}`), /* @__PURE__ */ (0, z.jsx)("small", {
		className: "sb-guild-relation",
		title: [`Schwelle ${Math.round(Number(a.threshold || 0) * 100)}% · Eskalation ${a.escalation}`, s ? `Rivalität: ${s.rounds} Runden, ${s.wins} Siege, ${s.losses} Niederlagen` : ""].filter(Boolean).join("\n"),
		children: o.join(" · ")
	});
}
function Le({ store: e, entry: t, pinnedId: n, saving: r }) {
	let i = n === t.id, a = r === t.role;
	return /* @__PURE__ */ (0, z.jsx)("button", {
		type: "button",
		className: "sb-guild-pin" + (i ? " is-pinned" : ""),
		"aria-pressed": i,
		disabled: a,
		title: i ? `Rolle ${t.role} wieder der Automatik überlassen` : `Rolle ${t.role} auf ${t.name} pinnen`,
		onClick: (n) => {
			n.stopPropagation(), e.setGuildPin?.({
				role: t.role,
				identityId: i ? null : t.id
			});
		},
		children: a ? "…" : i ? "Auto" : "Pin"
	});
}
function Re({ store: e }) {
	let t = C(e, (e) => e.guild), n = C(e, (e) => !!e.guildLoading), r = C(e, (e) => e.guildError || ""), i = C(e, (e) => e.guildSaving || null), a = t?.identities || [], o = t?.team || [], s = t?.selection?.pins || {}, c = Number(t?.teamSize) || 12, l = (0, _.useMemo)(() => me(a.map((e) => ({
		id: e.id,
		role: e.role
	}))), [a]), u = (0, _.useMemo)(() => {
		let e = new Set(o.map((e) => e.id));
		for (let t of Object.values(s)) t && e.add(t);
		return [...e].slice(0, 12);
	}, [o, s]), d = /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "sb-head",
		children: [/* @__PURE__ */ (0, z.jsx)("span", { children: "GILDE" }), /* @__PURE__ */ (0, z.jsx)("span", {
			className: "sb-guild-count",
			children: t ? `Pool ${a.length} · Team ${o.length}/${c}` : r ? "nicht lesbar" : "wird geladen"
		})]
	});
	return r ? /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "sb-section sb-guild",
		children: [d, /* @__PURE__ */ (0, z.jsxs)("p", {
			className: "sb-guild-empty",
			children: [
				"Gilde nicht lesbar: ",
				Pe(r, 120),
				" ",
				/* @__PURE__ */ (0, z.jsx)("button", {
					type: "button",
					className: "sb-guild-pin",
					onClick: () => e.loadGuild?.(),
					children: "Erneut laden"
				})
			]
		})]
	}) : !t || n && !a.length ? /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "sb-section sb-guild",
		children: [d, /* @__PURE__ */ (0, z.jsx)("p", {
			className: "sb-guild-empty",
			children: "Gilde lädt …"
		})]
	}) : a.length ? /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "sb-section sb-guild",
		children: [
			d,
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "sb-guild-team",
				"aria-label": "Gilden-Team",
				children: [o.map((t) => {
					let n = s[t.role] || null;
					return /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "sb-guild-member" + (n === t.id ? " is-pinned" : ""),
						title: [
							`${t.name} · ${t.roleLabel || t.role}`,
							`XP ${t.xp} · Level ${t.level}`,
							`Router ${t.router?.valid || 0}/${t.router?.attempts || 0}`,
							Fe(t) ? `Skills: ${Fe(t)}` : "",
							t.latest?.status || t.idle || ""
						].filter(Boolean).join("\n"),
						children: [
							/* @__PURE__ */ (0, z.jsx)("span", {
								className: "sb-guild-face",
								children: /* @__PURE__ */ (0, z.jsx)("img", {
									src: ue(l.get(t.id) || "runner"),
									alt: "",
									width: 17,
									height: 17,
									loading: "lazy",
									decoding: "async"
								})
							}),
							/* @__PURE__ */ (0, z.jsxs)("span", {
								className: "sb-guild-copy",
								children: [/* @__PURE__ */ (0, z.jsx)("b", { children: t.name }), /* @__PURE__ */ (0, z.jsxs)("small", { children: [
									Pe(t.roleLabel || t.role, 22),
									" · Lv ",
									t.level
								] })]
							}),
							/* @__PURE__ */ (0, z.jsxs)("span", {
								className: "sb-guild-actions",
								children: [/* @__PURE__ */ (0, z.jsxs)("span", {
									className: "sb-guild-xp",
									children: [t.xp, " EP"]
								}), /* @__PURE__ */ (0, z.jsx)(Le, {
									store: e,
									entry: t,
									pinnedId: n,
									saving: i
								})]
							}),
							/* @__PURE__ */ (0, z.jsx)(Ie, {
								store: e,
								actorId: t.id
							})
						]
					}, t.id);
				}), o.length ? null : /* @__PURE__ */ (0, z.jsx)("p", {
					className: "sb-guild-empty",
					children: "Noch keine Team-Slots. Der Pool wächst, sobald Modelle ausgewählt sind."
				})]
			}),
			/* @__PURE__ */ (0, z.jsxs)("details", {
				className: "sb-guild-pool",
				children: [/* @__PURE__ */ (0, z.jsxs)("summary", { children: ["Pool · ", a.length] }), /* @__PURE__ */ (0, z.jsx)("div", {
					className: "sb-guild-list",
					children: a.map((t) => {
						let n = s[t.role] || null, r = n && n !== t.id ? a.find((e) => e.id === n)?.name || "andere Persona" : "";
						return /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "sb-guild-row" + (t.team ? " is-team" : "") + (n === t.id ? " is-pinned" : ""),
							title: [
								`${t.provider}/${t.model}`,
								`Rolle ${t.roleLabel || t.role} · Ton ${t.toneLabel || t.tone}`,
								`XP ${t.xp} · Router ${t.router?.valid || 0}/${t.router?.attempts || 0}`,
								`${t.stats?.completed || 0} sauber · ${t.stats?.jobs || 0} Aufträge`,
								r ? `Rolle ${t.role} ist auf ${r} gepinnt` : "",
								Fe(t) ? `Skills: ${Fe(t)}` : "",
								t.latest?.stage || t.stage || ""
							].filter(Boolean).join("\n"),
							children: [
								/* @__PURE__ */ (0, z.jsx)("span", {
									className: "sb-guild-face",
									children: /* @__PURE__ */ (0, z.jsx)("img", {
										src: ue(l.get(t.id) || "runner"),
										alt: "",
										width: 17,
										height: 17,
										loading: "lazy",
										decoding: "async"
									})
								}),
								/* @__PURE__ */ (0, z.jsxs)("span", {
									className: "sb-guild-copy",
									children: [/* @__PURE__ */ (0, z.jsx)("b", { children: t.name }), /* @__PURE__ */ (0, z.jsx)("small", { children: Pe(t.provider + " / " + t.model, 30) })]
								}),
								/* @__PURE__ */ (0, z.jsxs)("span", {
									className: "sb-guild-actions",
									children: [/* @__PURE__ */ (0, z.jsx)("span", {
										className: "sb-guild-state",
										children: t.team ? "Team" : `Lv ${t.level}`
									}), /* @__PURE__ */ (0, z.jsx)(Le, {
										store: e,
										entry: t,
										pinnedId: n,
										saving: i
									})]
								}),
								u.includes(t.id) ? /* @__PURE__ */ (0, z.jsx)(Ie, {
									store: e,
									actorId: t.id
								}) : null
							]
						}, t.id);
					})
				})]
			})
		]
	}) : /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "sb-section sb-guild",
		children: [d, /* @__PURE__ */ (0, z.jsx)("p", {
			className: "sb-guild-empty",
			children: "Kein Modell im Pool. Unter „Modelle“ auswählen, dann bekommt jedes Modell/Provider-Paar seine Identität."
		})]
	});
}
// factory/web/WorkspaceAdd.jsx
function ze(e) {
	let t = String(e || "").split(/[\\/]/).filter(Boolean);
	return t.length ? t[t.length - 1] : "";
}
function Be(e) {
	return String(e || "").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);
}
function Ve(e, t) {
	let n = String(e || "");
	return n.includes("\\") ? `${n.replace(/[\\/]+$/, "")}\\${t}` : `${n.replace(/\/+$/, "")}/${t}`;
}
function He({ store: e, open: t, initialPath: n = "", initialName: r = "", notice: i = "", onClose: a }) {
	let [o, s] = (0, _.useState)("pick"), [c, l] = (0, _.useState)(""), [u, d] = (0, _.useState)({
		path: "",
		parent: null,
		entries: [],
		total: 0,
		truncated: !1
	}), [f, p] = (0, _.useState)(""), [m, h] = (0, _.useState)(""), [g, v] = (0, _.useState)(!1), [y, b] = (0, _.useState)(!0), [x, S] = (0, _.useState)(!1), [C, w] = (0, _.useState)(!1), [T, E] = (0, _.useState)(""), D = (0, _.useRef)(null), O = (0, _.useRef)(null), k = (0, _.useRef)(null), A = (0, _.useRef)(0), j = async (t = "") => {
		let n = ++A.current;
		w(!0), E("");
		try {
			let r = await e.browseWorkspace(t);
			if (n !== A.current) return;
			d(r), l(r.path || "");
		} catch (e) {
			if (n !== A.current) return;
			E(e.message || "Ordner konnte nicht gelesen werden"), l(u.path || "");
		} finally {
			n === A.current && w(!1);
		}
	};
	if ((0, _.useEffect)(() => {
		if (!t) return;
		s("pick"), p(""), b(!0), S(!1), E(""), w(!1), h(Be(r) || ""), v(!1), l(n || "");
		let e = document.activeElement;
		return j(n || ""), requestAnimationFrame(() => D.current?.focus?.()), () => {
			A.current += 1, e?.focus?.();
		};
	}, [t]), !t) return null;
	let ee = () => {
		u.path && (p(u.path), h((e) => g && e.trim() ? e : Be(ze(u.path))), s("confirm"), requestAnimationFrame(() => O.current?.focus?.()));
	}, M = (e) => {
		if (e.key === "Escape") {
			a?.();
			return;
		}
		if (e.key !== "Tab") return;
		let t = [...k.current?.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]") || []].filter((e) => e.offsetParent !== null);
		if (!t.length) return;
		let n = t[0], r = t[t.length - 1];
		e.shiftKey && document.activeElement === n ? (e.preventDefault(), r.focus()) : !e.shiftKey && document.activeElement === r && (e.preventDefault(), n.focus());
	}, N = (e = null) => {
		let t = String(e ?? D.current?.value ?? c ?? "").trim();
		t && t !== u.path && j(t);
	};
	return /* @__PURE__ */ (0, z.jsx)("div", {
		className: "workspace-overlay",
		id: "workspace-add",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "workspace-add-title",
		onClick: (e) => {
			e.target.id === "workspace-add" && a?.();
		},
		onKeyDown: M,
		children: /* @__PURE__ */ (0, z.jsxs)("div", {
			className: "workspace-window",
			ref: k,
			children: [/* @__PURE__ */ (0, z.jsxs)("header", { children: [/* @__PURE__ */ (0, z.jsxs)("div", { children: [/* @__PURE__ */ (0, z.jsx)("span", {
				className: "label",
				children: "Workspace-Registry"
			}), /* @__PURE__ */ (0, z.jsx)("h2", {
				id: "workspace-add-title",
				children: o === "pick" ? "Ordner auswählen" : "Workspace bestätigen"
			})] }), /* @__PURE__ */ (0, z.jsx)("button", {
				className: "ghost",
				type: "button",
				onClick: () => a?.(),
				"aria-label": "Workspace-Dialog schließen",
				children: "esc"
			})] }), o === "pick" ? /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "workspace-body",
				children: [
					/* @__PURE__ */ (0, z.jsx)("p", {
						className: "workspace-hint",
						children: "Wähle einen Ordner im serverseitigen Baum dieses Rechners. Der Pfad wird erst nach der Bestätigung registriert; bestehende Rechte und Schreibgrenzen bleiben unverändert."
					}),
					i ? /* @__PURE__ */ (0, z.jsx)("p", {
						className: "workspace-notice",
						role: "status",
						children: i
					}) : null,
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "workspace-pathrow",
						children: [/* @__PURE__ */ (0, z.jsx)("input", {
							ref: D,
							id: "workspace-path",
							"aria-label": "Ordnerpfad",
							value: c,
							onChange: (e) => l(e.target.value),
							onKeyDown: (e) => {
								e.key === "Enter" && N(e.currentTarget.value);
							},
							placeholder: "Absoluter Pfad, z. B. C:\\\\Projekte\\\\Mein-Projekt",
							spellCheck: "false",
							autoComplete: "off"
						}), /* @__PURE__ */ (0, z.jsx)("button", {
							className: "ghost",
							type: "button",
							onClick: () => N(),
							disabled: C,
							children: "Öffnen"
						})]
					}),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "workspace-crumbs",
						children: [/* @__PURE__ */ (0, z.jsx)("button", {
							className: "ghost",
							type: "button",
							disabled: C || !u.parent,
							onClick: () => j(u.parent),
							children: "↑ übergeordnet"
						}), /* @__PURE__ */ (0, z.jsx)("span", {
							className: "workspace-current",
							title: u.path,
							children: u.path || "—"
						})]
					}),
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "workspace-dirlist",
						"aria-label": "Unterordner",
						children: u.entries.length ? u.entries.map((e) => /* @__PURE__ */ (0, z.jsxs)("button", {
							type: "button",
							className: "workspace-dir",
							disabled: C,
							onClick: () => j(Ve(u.path, e)),
							title: e,
							children: [/* @__PURE__ */ (0, z.jsx)("span", {
								"aria-hidden": "true",
								children: "▸"
							}), /* @__PURE__ */ (0, z.jsx)("span", { children: e })]
						}, e)) : /* @__PURE__ */ (0, z.jsx)("div", {
							className: "workspace-empty",
							children: C ? "Lese Ordner …" : "Keine Unterordner"
						})
					}),
					u.truncated ? /* @__PURE__ */ (0, z.jsxs)("p", {
						className: "workspace-hint",
						children: [
							"Nur die ersten ",
							u.entries.length,
							" von ",
							u.total,
							" Ordnern werden angezeigt."
						]
					}) : null,
					T ? /* @__PURE__ */ (0, z.jsx)("p", {
						className: "workspace-error",
						role: "alert",
						children: T
					}) : null,
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "workspace-actions",
						children: [/* @__PURE__ */ (0, z.jsx)("button", {
							type: "button",
							className: "ghost",
							onClick: () => a?.(),
							children: "Abbrechen"
						}), /* @__PURE__ */ (0, z.jsx)("button", {
							type: "button",
							className: "primary",
							disabled: C || !u.path,
							onClick: ee,
							children: "Diesen Ordner wählen"
						})]
					})
				]
			}) : /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "workspace-body",
				children: [
					/* @__PURE__ */ (0, z.jsx)("p", {
						className: "workspace-hint",
						children: "Der Ordner wird als erlaubter Workspace registriert. Der Pfad ist danach serverseitig gebunden; die Auswahl in der Sidebar zeigt nur Name und Modus."
					}),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "workspace-review",
						id: "workspace-review",
						children: [/* @__PURE__ */ (0, z.jsx)("span", {
							className: "workspace-review-label",
							children: "Ordner"
						}), /* @__PURE__ */ (0, z.jsx)("code", { children: f })]
					}),
					/* @__PURE__ */ (0, z.jsxs)("label", {
						className: "workspace-field",
						htmlFor: "workspace-name",
						children: [/* @__PURE__ */ (0, z.jsx)("span", { children: "Projekt / Label" }), /* @__PURE__ */ (0, z.jsx)("input", {
							ref: O,
							id: "workspace-name",
							value: m,
							onChange: (e) => {
								v(!0), h(Be(e.target.value));
							},
							maxLength: 64,
							placeholder: "z. B. Mein-Projekt",
							autoComplete: "off"
						})]
					}),
					/* @__PURE__ */ (0, z.jsxs)("label", {
						className: "workspace-check",
						children: [/* @__PURE__ */ (0, z.jsx)("input", {
							type: "checkbox",
							checked: y,
							onChange: (e) => {
								b(e.target.checked), e.target.checked && S(!1);
							}
						}), /* @__PURE__ */ (0, z.jsx)("span", { children: "Nur lesen (empfohlen)" })]
					}),
					y ? null : /* @__PURE__ */ (0, z.jsxs)("label", {
						className: "workspace-check workspace-write",
						children: [/* @__PURE__ */ (0, z.jsx)("input", {
							type: "checkbox",
							checked: x,
							onChange: (e) => S(e.target.checked)
						}), /* @__PURE__ */ (0, z.jsx)("span", { children: "Ich bestätige Schreibzugriff auf diesen Ordner. Agenten dürfen dort nur mit der Rollen- und Freigabeprüfung schreiben." })]
					}),
					T ? /* @__PURE__ */ (0, z.jsx)("p", {
						className: "workspace-error",
						role: "alert",
						children: T
					}) : null,
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "workspace-actions",
						children: [/* @__PURE__ */ (0, z.jsx)("button", {
							type: "button",
							className: "ghost",
							onClick: () => s("pick"),
							children: "Zurück"
						}), /* @__PURE__ */ (0, z.jsx)("button", {
							type: "button",
							className: "primary",
							disabled: C || !m.trim() || !y && !x,
							onClick: async () => {
								if (!C && f) {
									if (!m.trim()) E("Workspace-Name fehlt");
									else if (!y && !x) E("Schreibzugriff ist nicht bestaetigt");
									else {
										w(!0), E("");
										try {
											await e.registerWorkspace({
												name: m.trim(),
												path: f,
												readOnly: y,
												confirmWritable: x
											}), a?.();
										} catch (e) {
											E(e.message || "Workspace konnte nicht registriert werden");
										} finally {
											w(!1);
										}
									}
								}
							},
							children: C ? "Registriere …" : "Workspace registrieren"
						})]
					})
				]
			})]
		})
	});
}
// factory/web/WorkspaceSidebar.jsx
var Ue = 6, We = 8;
function Ge(e) {
	let t = e.dataTransfer;
	if (!t) return "";
	let n = String(t.getData?.("text/uri-list") || "").split(/\r?\n/).find((e) => e.trim().startsWith("file:"));
	if (n) try {
		let e = new URL(n.trim()), t = decodeURIComponent(e.pathname || "");
		return /^\/[A-Za-z]:\//.test(t) && (t = t.slice(1)), e.host && (t = `//${e.host}${t}`), t;
	} catch {}
	let r = String(t.getData?.("text/plain") || "").trim();
	return /^(?:[A-Za-z]:[\\/]|\/)/.test(r) ? r : "";
}
function Ke(e) {
	let t = e.dataTransfer;
	if (!t) return "";
	let n = t.items?.[0];
	return String(n?.webkitGetAsEntry?.()?.name || t.files?.[0]?.name || "");
}
function qe() {
	return /* @__PURE__ */ (0, z.jsx)("svg", {
		width: "14",
		height: "14",
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": "true",
		children: /* @__PURE__ */ (0, z.jsx)("path", {
			d: "M1.8 4.2A1.4 1.4 0 0 1 3.2 2.8h3l1.3 1.4h5.3a1.4 1.4 0 0 1 1.4 1.4v6.2a1.4 1.4 0 0 1-1.4 1.4H3.2a1.4 1.4 0 0 1-1.4-1.4V4.2Z",
			stroke: "currentColor",
			strokeWidth: "1.35",
			strokeLinejoin: "round"
		})
	});
}
function Je() {
	return /* @__PURE__ */ (0, z.jsxs)("svg", {
		width: "14",
		height: "14",
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ (0, z.jsx)("circle", {
			cx: "8",
			cy: "8",
			r: "5.5",
			stroke: "currentColor",
			strokeWidth: "1.35"
		}), /* @__PURE__ */ (0, z.jsx)("path", {
			d: "M8 5v3l2 1.2",
			stroke: "currentColor",
			strokeWidth: "1.35",
			strokeLinecap: "round",
			strokeLinejoin: "round"
		})]
	});
}
function Ye({ store: e }) {
	let { sessions: t, jobs: n, workspaces: r, selectedSessionId: i, selectedWorkspace: a, projectLabel: o, connection: s, qualityTier: c } = C(e, (e) => ({
		sessions: e.sessions || [],
		jobs: e.status?.jobs || [],
		workspaces: e.workspaces || [],
		selectedSessionId: e.selectedSessionId || "",
		selectedWorkspace: e.selectedWorkspace || "",
		projectLabel: e.projectLabel || "",
		connection: e.connection || { state: "reconnecting" },
		qualityTier: e.qualityTier || "full"
	})), l = (0, _.useMemo)(() => {
		let e = [], n = /* @__PURE__ */ new Set();
		for (let t of r) {
			let r = `ws:${t.id}`;
			n.has(r) || (n.add(r), e.push({
				key: r,
				kind: "workspace",
				id: t.id,
				label: t.label || t.id,
				meta: t.available ? t.readOnly ? "read-only" : "schreibbar" : "inaktiv",
				active: a === t.id,
				source: t.source || "env",
				removable: !!t.removable,
				disabled: t.available === !1,
				reason: t.reason || ""
			}));
		}
		for (let r of t) {
			let t = String(r.project || "").trim();
			if (!t) continue;
			let i = `proj:${t.toLowerCase()}`;
			n.has(i) || (n.add(i), e.push({
				key: i,
				kind: "project",
				id: t,
				label: t,
				meta: r.workspace || "/project",
				active: o.toLowerCase() === t.toLowerCase() && !a
			}));
		}
		return e.length || e.push({
			key: "default-project",
			kind: "default",
			id: "",
			label: o || "Standard /project",
			meta: "lokal",
			active: !a
		}), e;
	}, [
		r,
		t,
		a,
		o
	]), u = (0, _.useMemo)(() => t.filter((e) => e.state === "active"), [t]), d = (0, _.useMemo)(() => t.filter((e) => e.state !== "active"), [t]), [f, p] = (0, _.useState)({
		projects: !1,
		active: !1
	}), m = f.projects ? l : l.slice(0, Ue), h = f.active ? u : u.slice(0, We), g = (e) => p((t) => ({
		...t,
		[e]: !t[e]
	})), v = (e, t, n) => t > n ? /* @__PURE__ */ (0, z.jsx)("button", {
		type: "button",
		className: "sb-more",
		"aria-expanded": f[e] ? "true" : "false",
		onClick: () => g(e),
		children: Ae(f[e], t)
	}) : null, [y, b] = (0, _.useState)(!1), [x, S] = (0, _.useState)(!1), [w, T] = (0, _.useState)({
		path: "",
		name: "",
		notice: ""
	});
	(0, _.useEffect)(() => {
		if (!a || !r.length) return;
		let t = r.find((e) => e.id === a);
		t && t.available !== !1 || e.setState({
			selectedWorkspace: "",
			projectLabel: ""
		});
	}, [
		r,
		a,
		e
	]);
	let E = (e = {}) => {
		T({
			path: e.path || "",
			name: e.name || "",
			notice: e.notice || ""
		}), S(!0);
	}, D = (e) => {
		e.preventDefault(), b(!1);
		let t = Ge(e), n = Ke(e);
		E({
			path: t,
			name: n,
			notice: t ? "Ordner erkannt. Prüfe Pfad und Modus und bestätige die Registrierung." : "Der Browser verrät beim Ziehen keinen absoluten Pfad. Wähle den Ordner im Baum; der Name ist bereits eingetragen."
		});
	}, O = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Set();
		for (let t of n) t.sessionId && (t.state === "running" || t.state === "waiting" || t.state === "queued") && e.add(t.sessionId);
		return e;
	}, [n]), k = () => {
		e.setMonitorTab("sessions"), requestAnimationFrame(() => {
			document.getElementById("chat-name")?.focus();
		});
	}, A = (n) => {
		if (!n.disabled) {
			if (n.kind === "workspace") {
				e.setState({ selectedWorkspace: n.id });
				let r = t.find((e) => e.workspace === n.id && e.state === "active");
				r && e.selectSession(r.id);
			} else if (n.kind === "project") {
				e.setState({
					projectLabel: n.id,
					selectedWorkspace: ""
				});
				let r = t.find((e) => String(e.project || "").trim().toLowerCase() === n.id.toLowerCase() && e.state === "active");
				r && e.selectSession(r.id);
			} else e.setState({ selectedWorkspace: "" });
		}
	}, j = s?.state || "reconnecting", ee = j === "live" ? c === "full" ? 4 : 3 : j === "stale" ? 2 : 1;
	return /* @__PURE__ */ (0, z.jsxs)("aside", {
		className: "sidebar",
		"aria-label": "Workspace und Sessions",
		children: [
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "sidebar-scroll",
				children: [
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "sb-section",
						children: [
							/* @__PURE__ */ (0, z.jsxs)("div", {
								className: "sb-head",
								children: [/* @__PURE__ */ (0, z.jsxs)("span", { children: ["PROJEKTE", /* @__PURE__ */ (0, z.jsxs)("small", { children: ["Werkstatt · ", l.length] })] }), /* @__PURE__ */ (0, z.jsx)("button", {
									type: "button",
									className: "sb-plus",
									title: "Workspace hinzufügen",
									onClick: () => E(),
									children: "+"
								})]
							}),
							/* @__PURE__ */ (0, z.jsxs)("div", {
								className: "sb-drop" + (y ? " is-over" : ""),
								onDragOver: (e) => {
									e.preventDefault(), b(!0);
								},
								onDragLeave: () => b(!1),
								onDrop: D,
								onClick: () => E(),
								role: "button",
								tabIndex: 0,
								onKeyDown: (e) => {
									(e.key === "Enter" || e.key === " ") && (e.preventDefault(), E());
								},
								title: "Ordner hierher ziehen oder im Ordnerbaum wählen",
								children: [/* @__PURE__ */ (0, z.jsx)("span", {
									className: "sb-drop-icon",
									"aria-hidden": "true",
									children: "＋"
								}), /* @__PURE__ */ (0, z.jsx)("span", { children: "Workspace hinzufügen" })]
							}),
							/* @__PURE__ */ (0, z.jsxs)("div", {
								className: "sb-list",
								children: [m.map((t) => /* @__PURE__ */ (0, z.jsxs)("div", {
									className: "sb-item" + (t.active ? " is-active" : "") + (t.disabled ? " is-disabled" : ""),
									title: `${t.label} (${t.meta}${t.reason ? " · " + t.reason : ""})`,
									children: [/* @__PURE__ */ (0, z.jsxs)("button", {
										type: "button",
										className: "sb-main",
										disabled: t.disabled,
										"aria-disabled": t.disabled || void 0,
										onClick: () => A(t),
										children: [
											/* @__PURE__ */ (0, z.jsx)("span", {
												className: "sb-icon",
												children: /* @__PURE__ */ (0, z.jsx)(qe, {})
											}),
											/* @__PURE__ */ (0, z.jsx)("span", {
												className: "sb-text",
												children: /* @__PURE__ */ (0, z.jsx)("span", {
													className: "sb-title",
													children: t.label
												})
											}),
											t.active ? /* @__PURE__ */ (0, z.jsx)("span", {
												className: "sb-spark",
												"aria-hidden": "true",
												children: "✦"
											}) : null
										]
									}), t.removable ? /* @__PURE__ */ (0, z.jsx)("span", {
										className: "sb-session-actions",
										children: /* @__PURE__ */ (0, z.jsx)("button", {
											type: "button",
											className: "sb-act is-danger",
											title: "Workspace aus der Registry entfernen (Ordner bleibt)",
											"aria-label": `${t.label} aus der Registry entfernen`,
											onClick: (n) => {
												n.stopPropagation(), e.removeWorkspace(t.id);
											},
											children: "×"
										})
									}) : null]
								}, t.key)), v("projects", l.length, Ue)]
							})
						]
					}),
					/* @__PURE__ */ (0, z.jsx)(Re, { store: e }),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "sb-section",
						children: [/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "sb-head",
							children: [/* @__PURE__ */ (0, z.jsxs)("span", { children: ["SESSIONS", /* @__PURE__ */ (0, z.jsxs)("small", { children: ["Kapitel · ", u.length] })] }), /* @__PURE__ */ (0, z.jsx)("button", {
								type: "button",
								className: "sb-plus",
								title: "Neue Session anlegen",
								onClick: k,
								children: "+"
							})]
						}), /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "sb-list",
							children: [h.length ? h.map((t) => {
								let n = t.id === i, r = O.has(t.id), a = Number(t.jobs || 0);
								return /* @__PURE__ */ (0, z.jsxs)("div", {
									className: "sb-item sb-session" + (n ? " is-active" : "") + (r ? " is-live" : ""),
									children: [/* @__PURE__ */ (0, z.jsxs)("button", {
										type: "button",
										className: "sb-main",
										onClick: () => e.selectSession(t.id),
										title: `${t.name}${t.project ? " · " + t.project : ""}`,
										"aria-current": n ? "true" : void 0,
										children: [
											/* @__PURE__ */ (0, z.jsx)("span", {
												className: "sb-icon",
												children: /* @__PURE__ */ (0, z.jsx)(Je, {})
											}),
											/* @__PURE__ */ (0, z.jsxs)("span", {
												className: "sb-text",
												children: [/* @__PURE__ */ (0, z.jsx)("span", {
													className: "sb-title",
													children: t.name
												}), /* @__PURE__ */ (0, z.jsx)("span", {
													className: "sb-sub",
													children: a === 1 ? "1 Auftrag" : `${a} Aufträge`
												})]
											}),
											r ? /* @__PURE__ */ (0, z.jsxs)("span", {
												className: "sb-bars",
												"aria-hidden": "true",
												children: [
													/* @__PURE__ */ (0, z.jsx)("i", {}),
													/* @__PURE__ */ (0, z.jsx)("i", {}),
													/* @__PURE__ */ (0, z.jsx)("i", {})
												]
											}) : null
										]
									}), /* @__PURE__ */ (0, z.jsx)("span", {
										className: "sb-session-actions",
										children: /* @__PURE__ */ (0, z.jsx)("button", {
											type: "button",
											className: "sb-act",
											title: `Session archivieren (${t.retentionDays || 30} Tage wiederherstellbar)`,
											"aria-label": `${t.name} archivieren`,
											onClick: (n) => {
												n.stopPropagation(), e.archiveActiveSession(t.id);
											},
											children: "⌄"
										})
									})]
								}, t.id);
							}) : /* @__PURE__ */ (0, z.jsx)("div", {
								className: "sb-empty",
								children: "Keine aktive Session"
							}), v("active", u.length, We)]
						})]
					}),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "sb-section",
						children: [/* @__PURE__ */ (0, z.jsx)("div", {
							className: "sb-head",
							children: /* @__PURE__ */ (0, z.jsxs)("span", { children: ["ARCHIV", /* @__PURE__ */ (0, z.jsxs)("small", { children: ["Chronik · ", d.length] })] })
						}), /* @__PURE__ */ (0, z.jsx)("div", {
							className: "sb-list",
							children: d.length ? d.map((t) => {
								let n = _e(t);
								return /* @__PURE__ */ (0, z.jsxs)("div", {
									className: "sb-item sb-archiv" + (t.id === i ? " is-active" : ""),
									children: [/* @__PURE__ */ (0, z.jsxs)("button", {
										type: "button",
										className: "sb-main",
										onClick: () => e.selectSession(t.id),
										title: `${t.name} · ${n}`,
										"aria-current": t.id === i ? "true" : void 0,
										children: [/* @__PURE__ */ (0, z.jsx)("span", {
											className: "sb-icon",
											children: /* @__PURE__ */ (0, z.jsx)(Je, {})
										}), /* @__PURE__ */ (0, z.jsxs)("span", {
											className: "sb-text",
											children: [/* @__PURE__ */ (0, z.jsx)("span", {
												className: "sb-title",
												children: t.name
											}), /* @__PURE__ */ (0, z.jsx)("span", {
												className: "sb-sub",
												children: n
											})]
										})]
									}), /* @__PURE__ */ (0, z.jsxs)("span", {
										className: "sb-session-actions",
										children: [/* @__PURE__ */ (0, z.jsx)("button", {
											type: "button",
											className: "sb-act",
											title: "Wiederherstellen",
											"aria-label": `${t.name} wiederherstellen`,
											onClick: (n) => {
												n.stopPropagation(), e.restoreArchivedSession(t.id);
											},
											children: "↺"
										}), /* @__PURE__ */ (0, z.jsx)("button", {
											type: "button",
											className: "sb-act is-danger",
											title: "Endgueltig loeschen (Workspace bleibt)",
											"aria-label": `${t.name} endgueltig loeschen`,
											onClick: (n) => {
												n.stopPropagation(), e.deleteArchivedSession(t.id);
											},
											children: "×"
										})]
									})]
								}, t.id);
							}) : /* @__PURE__ */ (0, z.jsx)("div", {
								className: "sb-empty",
								children: "Archiv leer"
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, z.jsx)(He, {
				store: e,
				open: x,
				initialPath: w.path,
				initialName: w.name,
				notice: w.notice,
				onClose: () => S(!1)
			}),
			/* @__PURE__ */ (0, z.jsxs)("button", {
				type: "button",
				id: "sb-github-open",
				className: "sb-github",
				onClick: () => e.setState({ drawer: {
					open: !0,
					kind: "github",
					title: "GitHub",
					payload: null,
					returnToId: "sb-github-open"
				} }),
				title: "GitHub verbinden und Worktrees verwalten",
				children: [/* @__PURE__ */ (0, z.jsx)("span", {
					className: "sb-github-mark",
					"aria-hidden": "true",
					children: "⌥"
				}), "GitHub-Verbindung"]
			}),
			/* @__PURE__ */ (0, z.jsxs)("a", {
				className: "sb-github sb-klassik",
				href: "/klassik",
				children: [/* @__PURE__ */ (0, z.jsx)("span", {
					className: "sb-github-mark",
					"aria-hidden": "true",
					children: "K"
				}), "Klassik-Leitstand"]
			}),
			/* @__PURE__ */ (0, z.jsxs)("button", {
				type: "button",
				id: "sb-perf-open",
				className: "sb-status-card",
				"data-state": j,
				onClick: () => e.openPerfDossier("sb-perf-open"),
				title: "Verbindung zum Daemon · Gilden-Puls · Leistung & Qualitätsstufen öffnen",
				children: [/* @__PURE__ */ (0, z.jsxs)("div", {
					className: "sb-status-left",
					children: [/* @__PURE__ */ (0, z.jsx)("span", {
						className: "sb-status-kicker",
						children: "Verbindung"
					}), /* @__PURE__ */ (0, z.jsxs)("span", {
						className: "sb-status-val",
						children: [/* @__PURE__ */ (0, z.jsx)("i", {
							className: "sb-status-dot",
							"aria-hidden": "true"
						}), Te(j)]
					})]
				}), /* @__PURE__ */ (0, z.jsx)("div", {
					className: "sb-signal",
					"aria-hidden": "true",
					children: [
						1,
						2,
						3,
						4
					].map((e) => /* @__PURE__ */ (0, z.jsx)("span", { className: e <= ee ? "on" : "" }, e))
				})]
			})
		]
	});
}
// factory/shared/domain.mjs
function Xe(e) {
	return e?.status || e?.state || "queued";
}
function Ze(e) {
	let t = String(e || "");
	return t.startsWith("tool.") ? "tool" : t.startsWith("routing.") ? "routing" : t.startsWith("board.") ? "board" : t.startsWith("orchestrator.") ? "adjust" : t.startsWith("skill.") ? "skill" : t.startsWith("progression.") ? "progression" : t.startsWith("job.") || t.startsWith("llm.") ? "job" : "system";
}
Object.freeze({
	orchestrator: "Kuro",
	"department-manager": "Aoi",
	"team-lead": "Ren",
	thinker: "Sora",
	atomizer: "Mio",
	editor: "Yui",
	crosscheck: "Nao",
	"static-analyst": "Hana",
	"test-agent": "Rin"
});
function Qe(e) {
	return Xe(e);
}
function $e(e) {
	let t = String(e ?? ""), n = 0x811c9dc5;
	for (let e = 0; e < t.length; e += 1) n ^= t.charCodeAt(e), n = Math.imul(n, 16777619);
	return n >>> 0;
}
function et(e, t) {
	return !Array.isArray(e) || e.length === 0 ? "" : e[$e(t) % e.length];
}
var tt = Object.freeze({
	orchestrator: {
		title: "Gildenmeister",
		toolNoun: "Leitstab",
		roomVerb: "koordiniert"
	},
	"department-manager": {
		title: "Sektor-Vogt",
		toolNoun: "Sektor-Tafel",
		roomVerb: "steuert"
	},
	"team-lead": {
		title: "Taktik-Hauptmann",
		toolNoun: "Marschplan",
		roomVerb: "taktet"
	},
	thinker: {
		title: "Runen-Denker",
		toolNoun: "Architektur-Karte",
		roomVerb: "durchdenkt"
	},
	atomizer: {
		title: "Werkstück-Teiler",
		toolNoun: "Trennkeil",
		roomVerb: "schneidet"
	},
	editor: {
		title: "Code-Schmied",
		toolNoun: "Amboss",
		roomVerb: "schmiedet"
	},
	crosscheck: {
		title: "Prüf-Klinge",
		toolNoun: "Prüfmaß",
		roomVerb: "durchleuchtet"
	},
	"static-analyst": {
		title: "Siegel-Wächter",
		toolNoun: "Prüfsiegel",
		roomVerb: "prüft"
	},
	"test-agent": {
		title: "Prüf-Gefährte",
		toolNoun: "Prüfstand",
		roomVerb: "verifiziert"
	},
	"red-team": {
		title: "Schatten-Späher",
		toolNoun: "Schwachstellen-Linse",
		roomVerb: "sondiert"
	},
	harden: {
		title: "Bollwerk-Schmied",
		toolNoun: "Schutzwall",
		roomVerb: "härtet"
	},
	compress: {
		title: "Sieb-Meister",
		toolNoun: "Feinsieb",
		roomVerb: "verdichtet"
	},
	distill: {
		title: "Alchemist",
		toolNoun: "Destille",
		roomVerb: "destilliert"
	}
});
function nt(e) {
	let t = String(e || "").toLowerCase();
	return tt[t] || {
		title: t || "Gefährte",
		toolNoun: "Werkbank",
		roomVerb: "bearbeitet"
	};
}
function rt(e = {}) {
	let t = e.payload && typeof e.payload == "object" ? e.payload : e, n = e.refs && typeof e.refs == "object" ? e.refs : e, r = String(e.type || ""), i = `${e.id ?? ""}|${e.t ?? ""}|${r}`, a = n.role || t.role || t.author || "", o = a ? nt(a).title : "", s = n.jobId || e.jobId || n.threadId || e.threadId || "", c = s ? `${s}  ` : "";
	if (r === "skill.activated") return c + `⚡ Fähigkeit aktiviert: ${t.skillName || "Skill"}${t.matchReason ? ` (${t.matchReason})` : ""}`;
	if (r.startsWith("skill.outjob.")) {
		if (t.summary) return c + t.summary;
		let e = t.skillName || t.sourceJobId || a;
		return c + et([
			`⚒ Skill-Schmiede Outjob für ${e}`,
			`⚒ Talentschmiede prüft Praxisfunde (${e})`,
			`⚒ Outjob feilt an der Fähigkeit (${e})`
		], i);
	}
	if (r.startsWith("skill.")) return t.summary ? c + t.summary : c + et([`${a || "Agent"} veredelt ‚${t.skillName || "Talent"}‘${t.level ? ` · Lv.${t.level}` : ""}`, `Talentbewegung bei ${a || "Gilde"}: ‚${t.skillName || "Talent"}‘`], i);
	if (r.startsWith("progression.")) return t.dialogue || t.summary ? c + (t.dialogue || t.summary) : c + et([`Erfahrungs-Update für ${t.agentName || a || "Gefährte"} (${t.xpDelta > 0 ? "+" : ""}${t.xpDelta || 0} XP)`, `Fortschritts-Eintrag: ${t.agentName || a || "Gefährte"}`], i);
	if (r.startsWith("routing.")) {
		let e = [
			t.von && t.nach ? `${t.von} → ${t.nach}` : t.provider || "Pfad",
			t.modell,
			t.grund || t.hinweis,
			t.status
		].filter(Boolean).join(" · ");
		return c + et([
			`Pfad-Wechsel: ${e}`,
			`Schlüssel-/Modellrouting: ${e}`,
			`Verbindungs-Signal: ${e}`
		], i);
	}
	if (r.startsWith("mission.")) {
		let n = [
			t.stage,
			t.bericht,
			t.hinweis,
			e.source || t.source
		].filter(Boolean).join(" · ");
		return c + et([
			`Missions-Takt: ${n || r}`,
			`Etappe gemeldet: ${n || r}`,
			`Fortschritt im Auftrag: ${n || r}`
		], i);
	}
	if (r === "llm.request") {
		let e = t.modell || t.model || "";
		return c + et([
			`${o || "Gefährte"} befragt Modell${e ? ` (${e})` : ""}`,
			`Denkanstoß an ${e || "Modell"} durch ${a || "Agent"}`,
			`Modellanfrage läuft${e ? ` · ${e}` : ""}`
		], i);
	}
	if (r === "llm.response" || r === "llm.done") return c + et([`Antwort eingetroffen für ${a || "Agent"}`, `Modell liefert Resultat an ${o || a || "Werkbank"}`], i);
	if (r.startsWith("tool.")) {
		let e = t.werkzeug || t.tool || t.art || "Werkzeug";
		return c + et([
			`${a || "Agent"} greift zu ${e}`,
			`Werkzeug-Einsatz: ${e}${a ? ` (${a})` : ""}`,
			`Klingenschlag mit ${e}`
		], i);
	}
	if (r === "job.queued" || r === "job.added") return c + et([
		`Neuer Auftrag für ${a || "Gilde"} eingereiht`,
		`Arbeitsauftrag an ${o || a || "Werkbank"} übergeben`,
		`Aufnahme in die Schmiede (${a || "offen"})`
	], i);
	if (r === "job.end" || r === "job.finished") {
		let e = t.exit;
		return e === 0 ? c + et([
			`${o || a || "Gefährte"} meldet sauberen Abschluss (Exit 0)`,
			`Werkstück fertiggestellt durch ${a || "Agent"} (Exit 0)`,
			`Auftrag rund abgeschlossen (${a || "Agent"} · Exit 0)`
		], i) : c + et([`${o || a || "Agent"} bricht mit Exit ${e ?? "?"} ab`, `Lauf beendet: ${t.status || "Fehler"} (Exit ${e ?? "?"})`], i);
	}
	if (r.startsWith("board.")) {
		let e = t.author || t.role || n.role || "Team";
		if (r === "board.post") return c + et([`${e} eröffnet eine Frage im Forum`, `Neuer Forums-Faden von ${e}`], i);
		if (r === "board.seen" || r === "board.fetch") return c + et([`${e} liest den Forums-Ping`, `${e} holt Rückfrage ab`], i);
		if (r === "board.answered" || r === "board.comment") return c + et([`${e} antwortet im Forum`, `Rückmeldung von ${e} eingegangen`], i);
	}
	return r === "daemon.recover" || r === "daemon.start" || r === "http.listen" ? c + et([
		"Schmiede-Daemon synchronisiert und einsatzbereit",
		"Leitstand lauscht am Takt — Werkbänke bereit",
		"Daemon-Wache hochgefahren"
	], i) : r === "capabilities.sync" ? c + et(["Fähigkeits- & Modellregister abgeglichen", "Werkzeug- und Rollenprofil synchronisiert"], i) : r === "job.start" || r === "job.claim" ? c + et([`${o || a || "Gefährte"} nimmt Arbeit am ${nt(a).toolNoun} auf`, `Lauf gestartet für ${a || "Agent"}`], i) : c + (t.werkzeug || t.art || t.status || n.role || t.role || t.author || t.hinweis || "");
}
function it({ activeJob: e = null, latestEvent: t = null, recentCompleted: n = null, actorName: r = "", phaseLabel: i = "", taskShort: a = "", nowMs: o = 0 } = {}) {
	let s = Math.floor((o || 0) / 45e3);
	if (e) {
		let t = e.role || "", n = nt(t), o = r || t, s = a || e.state, c = i || et([
			"Im Takt",
			"Am Werk",
			"Wacht"
		], `${e.id}|tag`);
		return {
			tagText: c,
			summary: et([
				`${o} ${n.roomVerb}: ${s}`,
				`${o} am ${n.toolNoun} — ${s}`,
				`${c}: ${o} · ${s}`
			], `${e.id}|${e.state}|${s}`)
		};
	}
	if (t) {
		let e = String(t.type || ""), n = rt(t).replace(/^[a-z0-9_-]+\s{2}/i, "").trim(), i = String(r || "").trim(), a = i && n.toLowerCase().startsWith(i.toLowerCase()), o = n ? i && !a && n.toLowerCase() !== i.toLowerCase() ? `${i} · ${n}` : n : `${i ? `${i} · ` : ""}${e}`;
		return {
			tagText: e.startsWith("llm.") ? "Stimme" : e.startsWith("tool.") ? t.werkzeug || t.payload?.werkzeug || "Klinge" : e.startsWith("routing.") ? "Pfad" : e.startsWith("skill.") ? "Talent" : e.startsWith("progression.") ? "Erfahrung" : "Impuls",
			summary: o
		};
	}
	if (n) {
		let e = r || n.role || "Gilde";
		return {
			tagText: n.exit === 0 ? "Vollendet" : "Geprüft",
			summary: et([`${e} legte ab: ${a || "Auftrag"}`, `Zuletzt am Amboss (${e}): ${a || "Auftrag"}`], `${n.id}|done`)
		};
	}
	return {
		tagText: et([
			"Wacht",
			"Ruht",
			"Bereit"
		], `idle-tag|${s}`),
		summary: et([
			"Gilde bereit — Wache am Feuer",
			"Werkbänke geordnet — wartet auf den nächsten Funken",
			"Ruhige Halle — die Schmiede hält den Takt bereit",
			"Alle Plätze aufmerksam — bereit für neue Aufträge"
		], `idle-sum|${s}`)
	};
}
// factory/ui/characters.js
var at = {
	orchestrator: "KR",
	"department-manager": "AO"
};
function ot(e, t = null) {
	let n = String(e || ""), r = n.replace(/[^a-z0-9]/gi, "");
	return {
		role: n,
		name: pe(n),
		glyph: at[n] || (r.slice(0, 2) || "??").toUpperCase(),
		accent: fe(n),
		portrait: t ? ue(t) : de(n)
	};
}
// factory/ui/graph-geometry.js
var st = 1060, ct = {
	dx: 800,
	dy: 280
}, lt = {
	px: 975,
	py: 280
}, ut = [
	{
		x: 300,
		y: 130
	},
	{
		x: 470,
		y: 120
	},
	{
		x: 640,
		y: 168
	},
	{
		x: 330,
		y: 390
	},
	{
		x: 500,
		y: 420
	},
	{
		x: 660,
		y: 380
	}
];
function dt(e, t) {
	return t || e > .9 ? "bad" : e > .6 ? "warm" : "signal";
}
function ft(e) {
	return 1.4 + Math.min(6, Math.max(0, Math.log10((e || 0) + 10) - .6));
}
function pt(e, t = 26) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n ? n.length > t ? n.slice(0, t - 1).trimEnd() + "…" : n : "";
}
var mt = /* @__PURE__ */ new Set([
	"orchestrator",
	"department-manager",
	"team-lead"
]), ht = /* @__PURE__ */ new Set([
	"crosscheck",
	"test-agent",
	"static-analyst",
	"reviewer",
	"auditor"
]);
function gt(e) {
	let t = 0x811c9dc5, n = String(e || "");
	for (let e = 0; e < n.length; e += 1) t ^= n.charCodeAt(e), t = Math.imul(t, 16777619);
	return t >>> 0;
}
function _t({ nodes: e = [], jobs: t = [], pairs: n = /* @__PURE__ */ new Map(), runningRoles: r = /* @__PURE__ */ new Set(), pingState: i = /* @__PURE__ */ new Map(), roleOfJob: a = /* @__PURE__ */ new Map(), nodeOfRole: o = /* @__PURE__ */ new Map() } = {}) {
	let s = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map();
	if (!e.length) return {
		posOf: s,
		nodeTiers: c,
		nodeColumns: l,
		hierarchyActive: !1
	};
	let u = new Map(t.map((e) => [e.id, e])), d = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map(), p = !1;
	for (let e of t) {
		if (!e?.parentId || !e.role) continue;
		let t = a.get(e.parentId) || u.get(e.parentId)?.role;
		t && t !== e.role && o.has(t) && o.has(e.role) && (p = !0, d.has(t) || d.set(t, /* @__PURE__ */ new Set()), d.get(t).add(e.role), f.has(e.role) || f.set(e.role, /* @__PURE__ */ new Set()), f.get(e.role).add(t));
	}
	let m = /* @__PURE__ */ new Map();
	for (let t of e) (mt.has(t.role) || d.has(t.role) && !f.has(t.role)) && m.set(t.role, 1);
	for (let t = 0; t < Math.min(6, e.length); t += 1) for (let [e, t] of d) {
		let n = m.get(e) || 1;
		for (let e of t) {
			let t = Math.min(3, n + 1);
			t > (m.get(e) || 0) && m.set(e, t);
		}
	}
	for (let t of e) {
		let e = m.get(t.role) || (mt.has(t.role) ? 1 : ht.has(t.role) ? 3 : 2);
		c.set(t.id, e);
	}
	let h = t.filter((e) => [
		"queued",
		"running",
		"waiting"
	].includes(String(e.state || ""))).length, g = !!(n && n.size);
	if (!p && h <= 1 && !g && t.length <= 1) return e.forEach((e, t) => {
		let n = ut[t % ut.length];
		s.set(e.id, {
			x: n.x,
			y: n.y
		}), l.set(e.id, t % 3 + 1);
	}), {
		posOf: s,
		nodeTiers: c,
		nodeColumns: l,
		hierarchyActive: !1
	};
	let _ = [
		266,
		458,
		644
	], v = [
		[],
		[],
		[]
	], y = [];
	for (let t of e) {
		let e = c.get(t.id) || 2, n = Math.max(0, Math.min(2, e - 1));
		v[n].length < 3 ? v[n].push(t) : y.push({
			node: t,
			preferredLane: n
		});
	}
	for (let e of y) {
		let t = [
			0,
			1,
			2
		].filter((e) => v[e].length < 3).sort((t, n) => Math.abs(t - e.preferredLane) - Math.abs(n - e.preferredLane) || v[t].length - v[n].length || t - n)[0];
		t !== void 0 && v[t].push(e.node);
	}
	for (let e = 0; e < v.length; e += 1) {
		let t = v[e], n = t.length === 1 ? [280] : t.length === 2 ? [180, 380] : [
			112,
			280,
			420
		];
		t.forEach((t, a) => {
			let o = gt(t.id + ":" + t.role), c = r.has(t.role) ? 9 : i.get(t.role) === "open" ? -7 : 0, u = (o % 5 - 2) * 1.25, d = (Math.floor(o / 5) % 7 - 3) * 1.5;
			s.set(t.id, {
				x: Math.round(_[e] + c + u),
				y: Math.round(n[a] + d)
			}), l.set(t.id, e + 1);
		});
	}
	return {
		posOf: s,
		nodeTiers: c,
		nodeColumns: l,
		hierarchyActive: p || new Set(c.values()).size > 1
	};
}
Object.freeze([
	{
		id: "queued",
		label: "eingereiht",
		order: 0
	},
	{
		id: "running",
		label: "laeuft",
		order: 1
	},
	{
		id: "waiting",
		label: "wartet",
		order: 2
	},
	{
		id: "verifying",
		label: "pruefung",
		order: 3
	},
	{
		id: "terminal",
		label: "abgeschlossen",
		order: 4
	}
]);
function vt(e) {
	if (!e || typeof e != "object") return {
		id: "queued",
		label: "eingereiht",
		order: 0,
		outcome: "unknown"
	};
	let t = String(e.state || "queued"), n = String(e.status || "");
	return t === "queued" ? {
		id: "queued",
		label: "eingereiht",
		order: 0,
		outcome: "pending"
	} : t === "waiting" ? {
		id: "waiting",
		label: "wartet",
		order: 2,
		outcome: "waiting"
	} : t === "running" ? e.cancelRequested || n === "verifying" || n === "retrying" ? {
		id: "verifying",
		label: "pruefung",
		order: 3,
		outcome: e.cancelRequested ? "cancelling" : n
	} : {
		id: "running",
		label: "laeuft",
		order: 1,
		outcome: "active"
	} : t === "complete" && Number(e.exit) === 0 ? {
		id: "terminal",
		label: n === "complete_with_errors" ? "abgeschlossen (warnung)" : "fertig",
		order: 4,
		outcome: n === "complete_with_errors" ? "warn" : "complete"
	} : t === "cancelled" || Number(e.exit) === 98 ? {
		id: "terminal",
		label: "abgebrochen",
		order: 4,
		outcome: "cancelled"
	} : t === "blocked" || Number(e.exit) === 96 ? {
		id: "terminal",
		label: "blockiert",
		order: 4,
		outcome: "blocked"
	} : {
		id: "terminal",
		label: "gescheitert",
		order: 4,
		outcome: "failed"
	};
}
function yt(e = []) {
	let t = {
		queued: 0,
		running: 0,
		waiting: 0,
		verifying: 0,
		terminal: 0
	};
	for (let n of e || []) {
		let e = vt(n);
		t[e.id] = (t[e.id] || 0) + 1;
	}
	return t;
}
// factory/ui/progression.js
function bt(e = null) {
	let t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map();
	if (!e || typeof e != "object") return {
		byAgent: t,
		byRole: n,
		swarm: null,
		calibration: null,
		recentImpulses: []
	};
	for (let [n, r] of Object.entries(e.agents || {})) t.set(n, r);
	for (let [t, r] of Object.entries(e.roles || {})) n.set(t, r);
	return {
		byAgent: t,
		byRole: n,
		swarm: e.swarm || null,
		calibration: e.calibration || null,
		recentImpulses: Array.isArray(e.recentImpulses) ? e.recentImpulses : [],
		recentActivations: Array.isArray(e.recentActivations) ? e.recentActivations : []
	};
}
function xt(e = null) {
	let t = [
		"arc-pulse",
		"ember-burst",
		"crystal-orbit",
		"prism-wave",
		"rune-flash",
		"void-ripple"
	], n = [
		"ring",
		"hex",
		"star",
		"wave",
		"spark",
		"shield"
	], r = [
		"dashed",
		"dotted",
		"solid",
		"orbit"
	], i = e && typeof e == "object" ? e : {}, a = (e) => /^#[0-9a-f]{6}$/i.test(String(e || ""));
	return {
		preset: t.includes(i.preset) ? i.preset : "crystal-orbit",
		auraShape: n.includes(i.auraShape) ? i.auraShape : "ring",
		trailStyle: r.includes(i.trailStyle) ? i.trailStyle : "orbit",
		primaryColor: a(i.primaryColor) ? String(i.primaryColor) : "#38bdf8",
		secondaryColor: a(i.secondaryColor) ? String(i.secondaryColor) : "#a855f7",
		durationMs: Math.max(700, Math.min(4500, Number(i.durationMs) || 1700)),
		particleCount: Math.max(2, Math.min(8, Number(i.particleCount) || 4)),
		intensity: Math.max(1, Math.min(3, Number(i.intensity) || 2)),
		label: String(i.label || "Skill-Aura").slice(0, 32)
	};
}
function St(e, t, n, r = 46) {
	if (e === "hex") return Array.from({ length: 6 }, (e, i) => {
		let a = Math.PI / 3 * i - Math.PI / 6;
		return `${i === 0 ? "M" : "L"} ${(t + Math.cos(a) * r).toFixed(1)} ${(n + Math.sin(a) * r).toFixed(1)}`;
	}).join(" ") + " Z";
	if (e === "star") return Array.from({ length: 12 }, (e, i) => {
		let a = i % 2 == 0 ? r + 4 : r - 7, o = Math.PI / 6 * i - Math.PI / 2;
		return `${i === 0 ? "M" : "L"} ${(t + Math.cos(o) * a).toFixed(1)} ${(n + Math.sin(o) * a).toFixed(1)}`;
	}).join(" ") + " Z";
	if (e === "shield") {
		let e = r * .86, i = r * .96;
		return `M ${t} ${(n - i).toFixed(1)} L ${(t + e).toFixed(1)} ${(n - i * .45).toFixed(1)} L ${(t + e * .78).toFixed(1)} ${(n + i * .55).toFixed(1)} L ${t} ${(n + i).toFixed(1)} L ${(t - e * .78).toFixed(1)} ${(n + i * .55).toFixed(1)} L ${(t - e).toFixed(1)} ${(n - i * .45).toFixed(1)} Z`;
	}
	return e === "spark" ? Array.from({ length: 8 }, (e, i) => {
		let a = i % 2 == 0 ? r + 6 : r - 11, o = Math.PI / 4 * i;
		return `${i === 0 ? "M" : "L"} ${(t + Math.cos(o) * a).toFixed(1)} ${(n + Math.sin(o) * a).toFixed(1)}`;
	}).join(" ") + " Z" : "";
}
function Ct(e = null, t = []) {
	let n = e?.swarm || {}, r = (t || []).filter((e) => e.jobsTotal > 0 || e.xp > 0);
	return {
		totalXp: Number(n.totalXp || 0),
		avgLevel: Number(n.avgLevel || 1),
		cleanJobs: Number(n.cleanJobs || 0),
		receiptChains: Number(n.receiptChains || 0),
		missionStages: Number(n.missionStages || 0),
		failedExperiences: Number(n.failedExperiences || 0),
		activeRoles: Number(n.activeRoles || r.length),
		skillsCount: Number(n.skillsCount || 0),
		secretPowers: Number(n.secretPowers || 0),
		fusionReadyAgents: Number(n.fusionReadyAgents || 0),
		calibrationBasis: e?.calibration?.basis || "default_baseline",
		thresholds: e?.calibration?.thresholds || [
			0,
			40,
			140,
			320
		]
	};
}
// factory/ui/swarm-health.js
var wt = Object.freeze([
	{
		id: "running",
		label: "schmiedet",
		color: "var(--signal)",
		hex: "#d7ff3f",
		cadence: "fast",
		order: 0
	},
	{
		id: "verifying",
		label: "wägt ab",
		color: "var(--sky)",
		hex: "#78c8ff",
		cadence: "medium",
		order: 1
	},
	{
		id: "waiting",
		label: "harrt",
		color: "var(--warn)",
		hex: "#ffb84d",
		cadence: "steady",
		order: 2
	},
	{
		id: "failed",
		label: "gescheitert",
		color: "var(--bad)",
		hex: "#ff6259",
		cadence: "urgent",
		order: 3
	},
	{
		id: "healthy",
		label: "gestärkt",
		color: "var(--mint)",
		hex: "#6ef7c8",
		cadence: "calm",
		order: 4
	},
	{
		id: "idle",
		label: "ruht",
		color: "var(--dim)",
		hex: "#a19280",
		cadence: "ambient",
		order: 5
	}
]), Tt = new Map(wt.map((e) => [e.id, e])), Et = 12e4, Dt = 3e4;
function Ot(e) {
	let t = e?.finishedAt || e?.startedAt || e?.createdAt || 0, n = typeof t == "number" ? t : Date.parse(t);
	return Number.isFinite(n) ? n : 0;
}
function kt(e, t = []) {
	let n = String(e?.id || ""), r = String(e?.role || ""), i = n === `role-${r}`;
	return t.filter((e) => e ? e.agentId ? e.agentId === n || i && e.role === r : e.role === r : !1).sort((e, t) => Ot(t) - Ot(e));
}
function At(e = {}, t = {}) {
	let n = String(e.role || ""), r = String(e.id || n || "agent"), i = Number(t.now || Date.now()), a = Array.isArray(t.jobs) ? t.jobs : [], o = t.currentJob || null, s = t.pingState instanceof Map ? t.pingState.get(n) : t.pingState?.[n] || null, c = t.runningRoles instanceof Set ? t.runningRoles : new Set(t.runningRoles || []), l = kt(e, a), u = !!(o && (o.agentId && o.agentId === r || !o.agentId && o.role === n || r === `role-${n}`)), d = l.find((e) => e.state === "running") || (u ? o : null), f = !(d || !a.some((e) => e && e.role === n && e.state === "running" && e.agentId && e.agentId !== r)), p = !!d || c.has(n) && !f, m = "idle", h = "bereit im Atelier";
	if (p) {
		let e = vt(d || { state: "running" });
		e.id === "verifying" ? (m = "verifying", h = e.outcome === "cancelling" ? "Abbruch wird geprüft" : `Auftrag in ${e.label}`) : (m = "running", h = d?.task ? `arbeitet: ${String(d.task).slice(0, 48)}` : "arbeitet an Auftrag");
	} else {
		let e = l[0] || null, t = Ot(e), n = t > 0 ? Math.max(0, i - t) : 0, r = e ? vt(e) : null, a = !(!e || r?.id !== "terminal" || r.outcome !== "failed" && r.outcome !== "blocked" && r.outcome !== "warn"), o = l.some((e) => e.state === "waiting" || e.state === "queued");
		a && (!t || n < Et) ? (m = "failed", h = r.outcome === "blocked" ? "Auftrag blockiert" : r.outcome === "warn" ? "Abschluss mit Warnungen" : `Auftrag fehlgeschlagen (Exit ${e.exit ?? "—"})`) : o || s === "open" ? (m = "waiting", h = s === "open" ? "offener Ping wartet auf Abruf" : "Auftrag wartet in Queue/Delegation") : s === "fetched" || s === "seen" ? (m = "verifying", h = s === "fetched" ? "Ping abgerufen, wird geprüft" : "Ping gelesen, Antwort offen") : e && r?.outcome === "complete" && (!t || n < Dt) && (m = "healthy", h = "Auftrag sauber abgeschlossen");
	}
	let g = Tt.get(m) || Tt.get("idle");
	return {
		agentId: r,
		role: n,
		state: g.id,
		label: g.label,
		color: g.color,
		hex: g.hex,
		cadence: g.cadence,
		reason: h
	};
}
function jt(e = [], t = {}) {
	let n = {
		running: 0,
		verifying: 0,
		waiting: 0,
		failed: 0,
		healthy: 0,
		idle: 0,
		total: 0
	}, r = /* @__PURE__ */ new Map();
	for (let i of e || []) {
		if (!i?.id) continue;
		let e = At(i, t);
		r.set(i.id, e), n[e.state] = (n[e.state] || 0) + 1, n.total += 1;
	}
	let i = t.connection?.state || "live", a = !!t.cooling, o = "nominal", s = "Stabil", c = "var(--mint)";
	i === "offline" || n.failed > 0 ? (o = "critical", s = n.failed > 0 ? `${n.failed} Fehler` : "Offline", c = "var(--bad)") : n.waiting > 0 || a || i === "stale" ? (o = "degraded", s = n.waiting > 0 ? `${n.waiting} wartet` : a ? "Cooldown" : "Veraltet", c = "var(--warn)") : (n.running > 0 || n.verifying > 0) && (o = "active", s = n.running > 0 ? `${n.running} aktiv` : `${n.verifying} prüft`, c = "var(--signal)");
	let l = 100;
	if (n.total > 0) {
		let e = n.failed * 35 + n.waiting * 12 + (a ? 10 : 0) + (i === "offline" ? 40 : i === "stale" ? 15 : 0);
		l = Math.max(0, Math.min(100, Math.round(100 - e / Math.max(1, n.total > 2 ? Math.sqrt(n.total) : 1))));
	} else i === "offline" && (l = 0);
	return {
		counts: n,
		byAgentId: r,
		overall: o,
		overallLabel: s,
		overallColor: c,
		score: l,
		states: wt
	};
}
// factory/ui/l4-scene.js
function Mt(e = {}, t = {}, n = { threads: [] }, r = {}, i = Date.now()) {
	let a = e && typeof e == "object" ? e : {}, o = t && typeof t == "object" ? t : {}, s = n && typeof n == "object" ? n : { threads: [] }, c = r?.connection || {
		state: "live",
		error: null
	}, l = a.baseUrlHost || a.provider?.host || "", u = a.jobs || [], d = o.keys || [], f = d.reduce((e, t) => e + t.rpm, 0), p = Math.max(1, d.reduce((e, t) => e + t.learnedLimit, 0)), m = f / p, h = d.some((e) => e.cooldownMs), g = (e) => !!e && (e.state === "running" || !!a.running && e.id === a.running), _ = u.find((e) => g(e) && e.id === a.running) || u.find(g) || null, v = u.find((e) => e.finishedAt && i - new Date(e.finishedAt).getTime() < 8e3) || null, y = !!_ || !!v, b = u.find((e) => e.tokens > 0) || u[0] || null, x = _ ? Math.round((_.promptChars || 0) / 4) : b?.tokens || 0, S = _ ? "~" : "", C = b?.completion || 0, w = {
		open: 4,
		fetched: 3,
		seen: 2,
		done: 1
	}, T = /* @__PURE__ */ new Set(), E = /* @__PURE__ */ new Map(), D = /* @__PURE__ */ new Map(), O = s.threads || [];
	for (let e of O) {
		let t = /* @__PURE__ */ new Set([
			e.author,
			...(e.comments || []).map((e) => e.author),
			...(e.pings || []).map((e) => e.role)
		]);
		t.delete("main"), t.delete(null), t.delete(void 0);
		for (let e of t) T.add(e);
		for (let t of e.pings || []) {
			let e = w[t.state] ? t.state : "done";
			(w[e] || 0) > (w[D.get(t.role)] || 0) && D.set(t.role, e);
		}
		let n = [...t];
		for (let t = 0; t < n.length; t++) for (let r = t + 1; r < n.length; r++) {
			let i = [n[t], n[r]].sort().join("|"), a = E.get(i) || {
				count: 0,
				state: "done",
				topic: ""
			};
			a.count += 1, !a.topic && e.title && (a.topic = pt(e.title, 22));
			for (let i of e.pings || []) {
				if (i.role !== n[t] && i.role !== n[r]) continue;
				let e = w[i.state] ? i.state : "done";
				w[e] > w[a.state] && (a.state = e);
			}
			E.set(i, a);
		}
	}
	let k = [.../* @__PURE__ */ new Set([
		...u.slice(0, 12).map((e) => e.role),
		...T,
		...a.dynamic || []
	])].slice(0, 6), A = (a.agents || []).filter((e) => e.state === "active"), j = /* @__PURE__ */ new Set(), ee = /* @__PURE__ */ new Set();
	for (let e of u) g(e) && (e.agentId && j.add(e.agentId), e.role && ee.add(e.role));
	let M = (e) => j.has(e.id) ? 4 : ee.has(e.role) ? 3 : D.get(e.role) === "open" ? 2 : +((e.jobs || 0) > 0), N = A.slice().sort((e, t) => M(t) - M(e) || (t.jobs || 0) - (e.jobs || 0) || (t.tokens || 0) - (e.tokens || 0) || String(e.id).localeCompare(String(t.id))).slice(0, 6), P = new Set(N.map((e) => e.role));
	for (let e of ee) P.has(e) || (N.unshift({
		id: "role-" + e,
		role: e,
		owner: "main",
		jobs: 0,
		tokens: 0,
		state: "active"
	}), P.add(e));
	if (N.length > 6 && (N.length = 6), !N.length) for (let e of k) N.push({
		id: "role-" + e,
		role: e,
		owner: "main",
		jobs: 0,
		tokens: 0,
		state: "declared"
	});
	let F = /* @__PURE__ */ new Map();
	for (let e of N) F.has(e.role) || F.set(e.role, e.id);
	let te = new Map(u.map((e) => [e.id, e.role])), ne = _t({
		nodes: N,
		jobs: u,
		pairs: E,
		runningRoles: ee,
		pingState: D,
		roleOfJob: te,
		nodeOfRole: F
	}), re = ne.posOf, ie = ne.nodeTiers, ae = ne.hierarchyActive, oe = [], se = /* @__PURE__ */ new Set();
	for (let e of u) {
		if (!e.parentId) continue;
		let t = te.get(e.parentId);
		if (!t) continue;
		let n = F.get(t), r = F.get(e.role);
		if (!n || !r || n === r) continue;
		let i = t + ">" + e.role;
		if (se.has(i)) continue;
		se.add(i);
		let a = re.get(n), o = re.get(r);
		a && o && oe.push({
			id: e.id,
			parentId: e.parentId,
			fromId: n,
			toId: r,
			parentRole: t,
			childRole: e.role,
			fromPos: a,
			toPos: o,
			task: pt(e.task, 24),
			state: e.state || "queued",
			isLive: e.state === "running" || e.state === "waiting" || e.state === "queued"
		});
	}
	let ce = O.filter((e) => e.author === "main").length + O.reduce((e, t) => e + (t.comments || []).filter((e) => e.author === "main").length, 0), le = dt(m, h), ue = le === "bad" ? "var(--bad)" : le === "warm" ? "var(--warn)" : "var(--signal)", de = ft(x), fe = ft(C), pe = (m > .75 ? .9 : 1.6) + "s", me = bt(r?.progression || null), I = Ct(r?.progression || null, r?.teamSlots || []), L = jt(N, {
		jobs: u,
		currentJob: _,
		pingState: D,
		runningRoles: ee,
		now: i,
		connection: c,
		cooling: h
	}), he = a.missions?.current || null, ge = _?.agentId || (_?.role ? F.get(_.role) : null), _e = ge ? re.get(ge) : null, ve = _e ? {
		nx: Number((_e.x / st).toFixed(3)),
		ny: Number((1 - _e.y / 560).toFixed(3))
	} : {
		nx: .48,
		ny: .52
	};
	return {
		now: i,
		host: l,
		jobs: u,
		keys: d,
		threads: O,
		totalRpm: f,
		limit: p,
		ratio: m,
		cooling: h,
		color: le,
		stroke: ue,
		dur: pe,
		upW: de,
		downW: fe,
		upTok: x,
		upEst: S,
		downTok: C,
		live: y,
		currentJob: _,
		recentJob: v,
		activeAgents: A,
		nodes: N,
		pairs: E,
		pingState: D,
		runningRoles: ee,
		posOf: re,
		nodeTiers: ie,
		hierarchyActive: ae,
		delegations: oe,
		mission: he,
		nodeOfRole: F,
		roleOfJob: te,
		mainPosts: ce,
		provider: a.provider || null,
		routingStrategy: o.strategy || "spread",
		activeModel: o.activeModel || a.modell || a.provider?.model || "",
		providersCount: Array.isArray(o.providers) ? o.providers.length : 1,
		focusPoint: ve,
		running: a.running || null,
		dynamic: a.dynamic || [],
		dx: ct.dx,
		dy: ct.dy,
		px: lt.px,
		py: lt.py,
		connection: c,
		progression: me,
		swarmProgress: I,
		swarmHealth: L,
		recentEvents: Array.isArray(r?.recentEvents) ? r.recentEvents : []
	};
}
function Nt(e) {
	if (!e) return "var(--dim)";
	if (e.cooldownMs > 0) return "var(--bad)";
	let t = Number(e.rpm || 0) / Math.max(1, Number(e.learnedLimit || 1));
	return t > .85 ? "var(--bad)" : t > .6 ? "var(--warn)" : Number(e.inflight || 0) > 0 ? "var(--signal)" : "var(--mint)";
}
function Pt(e) {
	if (!e) return {
		regret: "n/a",
		rejects: "n/a",
		loss: "n/a",
		worstLevel: "unknown"
	};
	let t = (e) => !Number(e?.samples || 0) || e?.value === null || e?.value === void 0 ? "n/a" : `${(Number(e.value) * 100).toFixed(1)}%`, n = [
		e.routeRegret?.level,
		e.contractRejectRate?.level,
		e.contextLossRate?.level
	], r = n.includes("fail") ? "fail" : n.includes("escalate") || n.includes("warn") ? "warn" : n.includes("ok") ? "ok" : "unknown";
	return {
		regret: t(e.routeRegret),
		rejects: t(e.contractRejectRate),
		loss: t(e.contextLossRate),
		worstLevel: r
	};
}
function Ft(e = {}, t = {}, n = [], { now: r = Date.now(), compact: i = !1 } = {}) {
	let a = e && typeof e == "object" ? e : {}, o = t && typeof t == "object" ? t : {}, s = Array.isArray(a.keys) ? a.keys : [], c = Array.isArray(a.providers) ? a.providers : [], l = a.strategy ? String(a.strategy) : "unknown", u = String(a.provider || o.provider?.id || c.find((e) => e.active)?.id || "default"), d = String(a.activeModel || o.modell || o.provider?.model || "—"), f = Pt(a.metrics || null), p = Array.isArray(o.jobs) ? o.jobs : [], m = p.find((e) => e.state === "running" || o.running && e.id === o.running) || null, h = p.find((e) => e.finishedAt && r - new Date(e.finishedAt).getTime() < 6e3) || null, g = o.missions?.current || null, _ = c.length ? c.slice(0, i ? 3 : 4) : [{
		id: u,
		name: o.provider?.name || u,
		free: !1,
		auth: "key",
		active: !0,
		defaultModel: d,
		keyCount: s.length,
		capacity: s.reduce((e, t) => e + Number(t.learnedLimit || 0), 0),
		models: d && d !== "—" ? [{
			id: d,
			weight: 1,
			free: !1,
			contextWindow: 128e3
		}] : []
	}], v = s.reduce((e, t) => e + Number(t.rpm || 0), 0), y = s.reduce((e, t) => e + Number(t.tpm || 0), 0), b = Math.max(1, s.reduce((e, t) => e + Number(t.learnedLimit || 0), 0)), x = s.reduce((e, t) => e + Number(t.inflight || 0), 0), S = s.filter((e) => Number(e.cooldownMs || 0) > 0).length, C = !!(m || h || x > 0), w = {
		id: "classifier",
		kind: "classifier",
		x: 112,
		y: 195,
		w: 176,
		h: 112,
		title: m ? pt(m.role, 18) : g?.scope || "Wache am Tor",
		subtitle: m ? pt(m.task || "Auftrag aktiv", 24) : g?.goal ? pt(g.goal, 24) : "Lauscht auf nächste Queste",
		meta: m ? `${Math.max(1, Math.round((m.promptChars || 0) / 4))} Kraft · aktiv` : `${p.length} letzte Taten`,
		active: !!m,
		color: m ? "var(--signal)" : "var(--sky)"
	}, T = {
		id: "gate",
		kind: "gate",
		x: 332,
		y: 195,
		w: 184,
		h: 126,
		title: l === "pinned" ? "Pfad: Gebunden" : l === "spread" ? "Pfad: Verteilt" : "Policy-Gate",
		subtitle: `Reue ${f.regret} · Abwehr ${f.rejects}`,
		meta: `Verlust ${f.loss} · ${_.length} Hallen`,
		active: C,
		color: f.worstLevel === "fail" ? "var(--bad)" : f.worstLevel === "warn" ? "var(--warn)" : C ? "var(--signal)" : "var(--mint)"
	}, E = _.length <= 1 ? 0 : Math.min(96, 268 / Math.max(1, _.length - 1)), D = 195 - (_.length - 1) * E / 2, O = _.map((e, t) => {
		let n = Array.isArray(e.models) ? e.models : [], r = n.slice(0, i ? 2 : 3), a = !!(e.active || e.id === u || m?.provider && m.provider === e.id), o = Math.round(D + t * E);
		return {
			id: `provider:${e.id}`,
			providerId: e.id,
			kind: "provider",
			x: 576,
			y: o,
			w: 214,
			h: Math.max(76, Math.min(104, 54 + r.length * 14)),
			title: pt(e.name || e.id, 22),
			subtitle: pt(e.defaultModel || d, 26),
			models: r,
			totalModels: n.length,
			free: !!e.free,
			capacity: Number(e.capacity || 0),
			keyCount: Number(e.keyCount || (a ? s.length : 0)),
			active: a,
			hot: a && C,
			color: a ? C ? "var(--signal)" : "var(--sky)" : "var(--dim)"
		};
	}), k = s.slice(0, i ? 4 : 6), A = k.length <= 1 ? 0 : Math.min(66, 292 / Math.max(1, k.length - 1)), j = 195 - (k.length - 1) * A / 2, ee = k.map((e, t) => {
		let n = Number(e.rpm || 0) / Math.max(1, Number(e.learnedLimit || 1)), r = !!(e.inflight > 0 || m && m.key === e.key), i = Math.round(j + t * A);
		return {
			id: `key:${e.key}`,
			keyId: e.key,
			kind: "key",
			x: 848,
			y: i,
			w: 196,
			h: 54,
			title: pt(e.key, 20),
			subtitle: `Atem ${e.rpm || 0}/${e.learnedLimit || 0} · ${e.latency || 0} ms`,
			meta: e.cooldownMs > 0 ? `Ruhezeit ${Math.round(e.cooldownMs / 1e3)}s` : `Fluss ${e.tpm || 0} · rein ${e.ok || 0}/fehl ${e.err || 0}`,
			ratio: Math.max(0, Math.min(1, n)),
			inflight: Number(e.inflight || 0),
			cooldownMs: Number(e.cooldownMs || 0),
			latency: Number(e.latency || 0),
			rpm: Number(e.rpm || 0),
			learnedLimit: Number(e.learnedLimit || 0),
			hot: r,
			color: Nt(e)
		};
	}), M = [];
	M.push({
		id: "e-clf-gate",
		fromX: w.x + w.w / 2,
		fromY: w.y,
		toX: T.x - T.w / 2,
		toY: T.y,
		color: C ? "var(--signal)" : "var(--sky)",
		width: C ? 2.6 : 1.5,
		animated: C,
		opacity: C ? .92 : .45,
		label: m ? "entsandt" : "ruhig"
	});
	let N = O.find((e) => e.active) || O[0] || null;
	for (let e of O) {
		let t = e.active && C;
		M.push({
			id: `e-gate-${e.id}`,
			fromX: T.x + T.w / 2,
			fromY: T.y,
			toX: e.x - e.w / 2,
			toY: e.y,
			color: t ? "var(--signal)" : e.active ? "var(--sky)" : "var(--dim)",
			width: t ? 2.6 : e.active ? 1.8 : 1.1,
			animated: t,
			opacity: t ? .92 : e.active ? .65 : .24,
			label: e.active ? l === "pinned" ? "gebunden" : l === "spread" ? "leitpfad" : "aktiv" : "ersatz"
		});
	}
	if (N) for (let e of ee) {
		let t = e.hot || C && e.cooldownMs === 0 && x === 0 && e === ee[0];
		M.push({
			id: `e-prov-${e.id}`,
			fromX: N.x + N.w / 2,
			fromY: N.y,
			toX: e.x - e.w / 2,
			toY: e.y,
			color: e.cooldownMs > 0 ? "var(--bad)" : t ? e.color : "var(--dim)",
			width: t ? 2.3 : 1.15,
			animated: t,
			opacity: e.cooldownMs > 0 ? .42 : t ? .9 : .3,
			label: e.inflight > 0 ? `${e.inflight} aktiv` : ""
		});
	}
	let P = (Array.isArray(n) ? n : []).filter((e) => {
		let t = String(e?.type || "");
		return t.startsWith("routing.") || t.startsWith("llm.");
	}).slice(-12).reverse().map((e, t) => {
		let n = e.payload && typeof e.payload == "object" ? e.payload : e, r = [
			n.von && n.nach ? `${n.von}→${n.nach}` : n.provider || e.provider,
			n.modell || n.model || e.model,
			n.grund || n.reason || n.status || n.phase,
			n.latencyMs ? `${n.latencyMs}ms` : ""
		].filter(Boolean).join(" · ") || "Pfad-Impuls";
		return {
			id: e.id || `${e.t || ""}-${t}`,
			time: String(e.t || "").slice(11, 19) || "--:--:--",
			type: String(e.type || "routing"),
			msg: r,
			fresh: t === 0
		};
	});
	return {
		width: 980,
		height: 390,
		live: C,
		strategy: l,
		activeProviderId: u,
		activeModel: d,
		totalRpm: v,
		totalTpm: y,
		totalLimit: b,
		totalInflight: x,
		coolingCount: S,
		keysCount: s.length,
		providersCount: _.length,
		metrics: f,
		classifierNode: w,
		gateNode: T,
		providerNodes: O,
		keyNodes: ee,
		edges: M,
		events: P
	};
}
// factory/web/SmartRouterGraph.jsx
function It(e, t, n, r) {
	let i = Math.max(24, (n - e) * .48);
	return `M ${e} ${t} C ${e + i} ${t}, ${n - i} ${r}, ${n} ${r}`;
}
function Lt({ store: e, compact: t = !1, onOpenFull: n = null }) {
	let { routing: r, recentRoutingEvents: i, recentEvents: a, status: o, qualityTier: s, reducedMotion: c } = C(e, e.selectors.routes, y), [l, u] = (0, _.useState)("gate"), d = (0, _.useMemo)(() => i?.length ? i : (a || []).filter((e) => {
		let t = String(e?.type || "");
		return t.startsWith("routing.") || t.startsWith("llm.");
	}), [i, a]), f = (0, _.useMemo)(() => Ft(r || {}, o || {}, d, { compact: t }), [
		r,
		o,
		d,
		t
	]), p = !c && s !== "not", m = (0, _.useMemo)(() => [
		f.classifierNode,
		f.gateNode,
		...f.providerNodes,
		...f.keyNodes
	], [f]).find((e) => e.id === l) || f.gateNode, h = () => /* @__PURE__ */ (0, z.jsx)("div", {
		className: "sr-svg-stage",
		children: /* @__PURE__ */ (0, z.jsxs)("svg", {
			className: "sr-svg",
			viewBox: "0 0 980 390",
			preserveAspectRatio: "xMidYMid meet",
			role: "img",
			"aria-label": "Smart Router Entscheidungs- und Key-Graph",
			children: [
				/* @__PURE__ */ (0, z.jsx)("defs", { children: /* @__PURE__ */ (0, z.jsxs)("filter", {
					id: "sr-glow",
					x: "-25%",
					y: "-25%",
					width: "150%",
					height: "150%",
					children: [/* @__PURE__ */ (0, z.jsx)("feGaussianBlur", {
						stdDeviation: "2.8",
						result: "blur"
					}), /* @__PURE__ */ (0, z.jsxs)("feMerge", { children: [/* @__PURE__ */ (0, z.jsx)("feMergeNode", { in: "blur" }), /* @__PURE__ */ (0, z.jsx)("feMergeNode", { in: "SourceGraphic" })] })]
				}) }),
				/* @__PURE__ */ (0, z.jsx)("g", {
					className: "sr-edges",
					children: f.edges.map((e, t) => {
						let n = It(e.fromX, e.fromY, e.toX, e.toY), r = "sr-edge" + (e.animated && p ? " is-flow" : p ? " is-idle" : "");
						return /* @__PURE__ */ (0, z.jsxs)("g", { children: [/* @__PURE__ */ (0, z.jsx)("path", {
							className: r,
							d: n,
							stroke: e.color,
							strokeWidth: e.width,
							strokeOpacity: e.opacity,
							filter: e.animated && s === "full" ? "url(#sr-glow)" : void 0
						}), p && (e.animated || t % 2 == 0) ? /* @__PURE__ */ (0, z.jsx)("circle", {
							className: "sr-packet",
							r: e.animated ? 3.5 : 2.1,
							fill: e.animated ? e.color : "#ffe391",
							opacity: e.animated ? .92 : .42,
							children: /* @__PURE__ */ (0, z.jsx)("animateMotion", {
								dur: e.animated ? "1.6s" : "5.4s",
								repeatCount: "indefinite",
								begin: `${(t * .35).toFixed(2)}s`,
								path: n
							})
						}) : null] }, e.id);
					})
				}),
				/* @__PURE__ */ (0, z.jsxs)("g", {
					className: `sr-node${m.id === f.classifierNode.id ? " is-selected" : ""}`,
					onClick: () => u(f.classifierNode.id),
					children: [
						/* @__PURE__ */ (0, z.jsx)("rect", {
							x: f.classifierNode.x - f.classifierNode.w / 2,
							y: f.classifierNode.y - f.classifierNode.h / 2,
							width: f.classifierNode.w,
							height: f.classifierNode.h,
							rx: 13,
							fill: "rgba(26, 17, 11, 0.94)",
							stroke: f.classifierNode.color,
							strokeWidth: f.classifierNode.active ? 1.8 : 1.2
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-kicker",
							x: f.classifierNode.x,
							y: f.classifierNode.y - 34,
							textAnchor: "middle",
							children: "AUFTRAG / FOKUS"
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-title",
							x: f.classifierNode.x,
							y: f.classifierNode.y - 12,
							textAnchor: "middle",
							children: f.classifierNode.title
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-sub",
							x: f.classifierNode.x,
							y: f.classifierNode.y + 8,
							textAnchor: "middle",
							children: f.classifierNode.subtitle
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-sub",
							x: f.classifierNode.x,
							y: f.classifierNode.y + 28,
							textAnchor: "middle",
							fill: f.classifierNode.color,
							children: f.classifierNode.meta
						})
					]
				}),
				/* @__PURE__ */ (0, z.jsxs)("g", {
					className: `sr-node${m.id === f.gateNode.id ? " is-selected" : ""}`,
					onClick: () => u(f.gateNode.id),
					children: [
						/* @__PURE__ */ (0, z.jsx)("rect", {
							x: f.gateNode.x - f.gateNode.w / 2,
							y: f.gateNode.y - f.gateNode.h / 2,
							width: f.gateNode.w,
							height: f.gateNode.h,
							rx: 15,
							fill: "rgba(32, 21, 14, 0.96)",
							stroke: f.gateNode.color,
							strokeWidth: f.gateNode.active ? 2 : 1.3
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-kicker",
							x: f.gateNode.x,
							y: f.gateNode.y - 40,
							textAnchor: "middle",
							children: "PFAD-TOR"
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-title",
							x: f.gateNode.x,
							y: f.gateNode.y - 16,
							textAnchor: "middle",
							children: f.gateNode.title
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-sub",
							x: f.gateNode.x,
							y: f.gateNode.y + 8,
							textAnchor: "middle",
							children: f.gateNode.subtitle
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-sub",
							x: f.gateNode.x,
							y: f.gateNode.y + 28,
							textAnchor: "middle",
							fill: f.gateNode.color,
							children: f.gateNode.meta
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-sub",
							x: f.gateNode.x,
							y: f.gateNode.y + 46,
							textAnchor: "middle",
							children: f.live ? "● Pfad fließt" : "◌ Wache am Tor"
						})
					]
				}),
				f.providerNodes.map((e) => /* @__PURE__ */ (0, z.jsxs)("g", {
					className: `sr-node${m.id === e.id ? " is-selected" : ""}`,
					onClick: () => u(e.id),
					children: [
						/* @__PURE__ */ (0, z.jsx)("rect", {
							x: e.x - e.w / 2,
							y: e.y - e.h / 2,
							width: e.w,
							height: e.h,
							rx: 12,
							fill: e.active ? "rgba(30, 22, 15, 0.96)" : "rgba(20, 14, 10, 0.85)",
							stroke: e.color,
							strokeWidth: e.hot ? 1.9 : e.active ? 1.5 : 1
						}),
						/* @__PURE__ */ (0, z.jsxs)("text", {
							className: "sr-node-kicker",
							x: e.x - e.w / 2 + 12,
							y: e.y - e.h / 2 + 15,
							children: [
								e.active ? "STIMMEN-HALLE" : "ERSATZ-HALLE",
								" ",
								e.free ? "· FREI" : ""
							]
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-title",
							x: e.x - e.w / 2 + 12,
							y: e.y - e.h / 2 + 32,
							children: e.title
						}),
						e.models.map((t, n) => /* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-sub",
							x: e.x - e.w / 2 + 12,
							y: e.y - e.h / 2 + 49 + n * 14,
							children: `${String(t.id || "").split("/").pop().slice(0, 18)} · Gewicht ${t.weight ?? 1}${t.free ? " (frei)" : ""}`
						}, t.id || n))
					]
				}, e.id)),
				f.keyNodes.length ? f.keyNodes.map((e) => {
					let t = e.w - 24, n = Math.round(t * e.ratio);
					return /* @__PURE__ */ (0, z.jsxs)("g", {
						className: `sr-node${m.id === e.id ? " is-selected" : ""}`,
						onClick: () => u(e.id),
						children: [
							/* @__PURE__ */ (0, z.jsx)("rect", {
								x: e.x - e.w / 2,
								y: e.y - e.h / 2,
								width: e.w,
								height: e.h,
								rx: 10,
								fill: "rgba(22, 15, 10, 0.94)",
								stroke: e.color,
								strokeWidth: e.hot ? 1.8 : 1.15
							}),
							/* @__PURE__ */ (0, z.jsx)("circle", {
								cx: e.x - e.w / 2 + 14,
								cy: e.y - 11,
								r: 4,
								fill: e.color
							}),
							/* @__PURE__ */ (0, z.jsx)("text", {
								className: "sr-node-title",
								x: e.x - e.w / 2 + 24,
								y: e.y - 7,
								children: e.title
							}),
							/* @__PURE__ */ (0, z.jsx)("text", {
								className: "sr-node-sub",
								x: e.x - e.w / 2 + 12,
								y: e.y + 8,
								children: e.subtitle
							}),
							/* @__PURE__ */ (0, z.jsx)("rect", {
								x: e.x - e.w / 2 + 12,
								y: e.y + 15,
								width: t,
								height: 4,
								rx: 2,
								fill: "rgba(246, 232, 210, 0.12)"
							}),
							/* @__PURE__ */ (0, z.jsx)("rect", {
								x: e.x - e.w / 2 + 12,
								y: e.y + 15,
								width: Math.max(2, n),
								height: 4,
								rx: 2,
								fill: e.color
							})
						]
					}, e.id);
				}) : /* @__PURE__ */ (0, z.jsxs)("g", {
					className: "sr-node",
					children: [
						/* @__PURE__ */ (0, z.jsx)("rect", {
							x: 750,
							y: 163,
							width: 196,
							height: 64,
							rx: 10,
							fill: "rgba(22, 15, 10, 0.9)",
							stroke: "var(--warn)",
							strokeDasharray: "4 4"
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-title",
							x: 848,
							y: 191,
							textAnchor: "middle",
							children: "Keine Schlüssel"
						}),
						/* @__PURE__ */ (0, z.jsx)("text", {
							className: "sr-node-sub",
							x: 848,
							y: 209,
							textAnchor: "middle",
							children: "Kein Modell im Pool"
						})
					]
				})
			]
		})
	});
	return t ? /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "sr-compact-wrap",
		id: "smart-router-preview",
		"aria-label": "Routing-Vorschau",
		children: [/* @__PURE__ */ (0, z.jsxs)("div", {
			className: "sr-head-bar",
			children: [/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "sr-pill-strip",
				children: [/* @__PURE__ */ (0, z.jsxs)("span", {
					className: `sr-pill${f.live ? " is-live" : ""}`,
					children: [
						/* @__PURE__ */ (0, z.jsx)("b", { children: f.strategy }),
						" · ",
						f.totalRpm,
						"/",
						f.totalLimit,
						" RPM"
					]
				}), /* @__PURE__ */ (0, z.jsxs)("span", {
					className: "sr-pill",
					children: ["Stimme ", /* @__PURE__ */ (0, z.jsx)("b", { children: String(f.activeModel || "—").split("/").pop().slice(0, 18) })]
				})]
			}), n ? /* @__PURE__ */ (0, z.jsx)("button", {
				type: "button",
				className: "ghost",
				onClick: n,
				id: "open-router-stage",
				children: "große ansicht"
			}) : null]
		}), h()]
	}) : /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "sr-wrap",
		id: "smart-router-graph",
		"aria-label": "Detailliertes Routing-Netzwerk",
		children: [
			/* @__PURE__ */ (0, z.jsx)("div", {
				className: "sr-head-bar",
				children: /* @__PURE__ */ (0, z.jsxs)("div", {
					className: "sr-pill-strip",
					children: [
						/* @__PURE__ */ (0, z.jsxs)("span", {
							className: `sr-pill${f.live ? " is-live" : ""}`,
							children: ["Router ", /* @__PURE__ */ (0, z.jsx)("b", { children: f.live ? "Aktiv" : "Ruht" })]
						}),
						/* @__PURE__ */ (0, z.jsxs)("span", {
							className: "sr-pill",
							children: ["Strategie ", /* @__PURE__ */ (0, z.jsx)("b", { children: f.strategy })]
						}),
						/* @__PURE__ */ (0, z.jsxs)("span", {
							className: "sr-pill",
							children: ["Stimme ", /* @__PURE__ */ (0, z.jsx)("b", { children: f.activeModel })]
						}),
						/* @__PURE__ */ (0, z.jsxs)("span", {
							className: `sr-pill${f.coolingCount > 0 ? " is-warn" : ""}`,
							children: [
								"Schlüssel ",
								/* @__PURE__ */ (0, z.jsx)("b", { children: f.keysCount }),
								" · Im Flug ",
								/* @__PURE__ */ (0, z.jsx)("b", { children: f.totalInflight }),
								" · ",
								f.totalRpm,
								"/",
								f.totalLimit,
								" RPM"
							]
						})
					]
				})
			}),
			h(),
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "sr-footer-grid",
				children: [/* @__PURE__ */ (0, z.jsxs)("div", {
					className: "sr-event-strip",
					children: [/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "sr-box-head",
						children: [/* @__PURE__ */ (0, z.jsx)("span", { children: "Live-Signale" }), /* @__PURE__ */ (0, z.jsxs)("span", { children: [f.events.length, " Zeichen"] })]
					}), /* @__PURE__ */ (0, z.jsx)("div", {
						className: "sr-stream-list",
						children: f.events.length ? f.events.map((e) => /* @__PURE__ */ (0, z.jsxs)("div", {
							className: `sr-stream-row${e.fresh ? " is-fresh" : ""}`,
							children: [
								/* @__PURE__ */ (0, z.jsx)("span", { children: e.time }),
								/* @__PURE__ */ (0, z.jsx)("span", {
									className: "sr-ev-type",
									children: e.type
								}),
								/* @__PURE__ */ (0, z.jsx)("span", {
									className: "sr-ev-msg",
									title: e.msg,
									children: e.msg
								})
							]
						}, e.id)) : /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "sr-stream-row",
							children: [
								/* @__PURE__ */ (0, z.jsx)("span", { children: "--:--:--" }),
								/* @__PURE__ */ (0, z.jsx)("span", {
									className: "sr-ev-type",
									children: "leer"
								}),
								/* @__PURE__ */ (0, z.jsx)("span", {
									className: "sr-ev-msg",
									children: "Router bereit — nächste Entscheidung erscheint live"
								})
							]
						})
					})]
				}), /* @__PURE__ */ (0, z.jsxs)("div", {
					className: "sr-inspector",
					children: [/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "sr-box-head",
						children: [/* @__PURE__ */ (0, z.jsx)("span", { children: "Router-Inspektor" }), /* @__PURE__ */ (0, z.jsx)("span", { children: m.kind })]
					}), /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "sr-kv",
						children: [
							/* @__PURE__ */ (0, z.jsx)("span", { children: "Name" }),
							/* @__PURE__ */ (0, z.jsx)("span", { children: m.title }),
							/* @__PURE__ */ (0, z.jsx)("span", { children: "Stand" }),
							/* @__PURE__ */ (0, z.jsx)("span", { children: m.subtitle || "—" }),
							/* @__PURE__ */ (0, z.jsx)("span", { children: "Auslastung" }),
							/* @__PURE__ */ (0, z.jsx)("span", { children: m.meta || `${m.capacity || 0} RPM-Grenze` }),
							/* @__PURE__ */ (0, z.jsx)("span", { children: "Routing-Werte" }),
							/* @__PURE__ */ (0, z.jsxs)("span", { children: [
								"Umweg ",
								f.metrics.regret,
								" · Abwehr ",
								f.metrics.rejects,
								" · Verlust ",
								f.metrics.loss
							] })
						]
					})]
				})]
			})
		]
	});
}
// factory/web/BuehnenText.jsx
var Rt = 8e3;
function zt({ store: e }) {
	let t = C(e, (e) => e.guild), [n, r] = (0, _.useState)([]), [i, a] = (0, _.useState)(0), o = (0, _.useMemo)(() => (Array.isArray(t?.team) ? t.team : []).slice(0, 12).filter((e) => e?.latest?.stage || e?.stage), [t]);
	(0, _.useEffect)(() => {
		if (o.length) return;
		let e = !0;
		return P("/api/identities").then((t) => {
			e && r((Array.isArray(t?.identities) ? t.identities : []).filter((e) => e?.latest?.stage || e?.stageText));
		}).catch(() => {}), () => {
			e = !1;
		};
	}, [o.length]);
	let s = o.length ? o : n;
	(0, _.useEffect)(() => {
		if (s.length < 2) return;
		let e = setInterval(() => a((e) => (e + 1) % s.length), Rt);
		return () => clearInterval(e);
	}, [s.length]);
	let c = (0, _.useMemo)(() => s[i % (s.length || 1)] || null, [s, i]), l = c?.latest || {}, u = l.stage || c?.stage || c?.stageText || "Die Bühne wartet auf den ersten Zug.", d = l.status || "", f = t?.cap || 100, p = [
		c?.name || c?.role,
		c?.roleLabel || c?.role || "",
		c?.level ? "Lv " + c.level : "",
		c?.toneLabel ? "Ton: " + c.toneLabel : "",
		c?.lines ? "Pool " + (c.lines.total || 0) + "/" + f : ""
	].filter(Boolean).join(" · ");
	return /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "l4-buehnen-text",
		"aria-live": "polite",
		children: [
			/* @__PURE__ */ (0, z.jsx)("span", {
				className: "l4-bt-kicker",
				children: "Bühne"
			}),
			/* @__PURE__ */ (0, z.jsx)("p", {
				className: "l4-bt-line",
				children: u
			}),
			d ? /* @__PURE__ */ (0, z.jsx)("p", {
				className: "l4-bt-quote",
				children: d
			}) : null,
			/* @__PURE__ */ (0, z.jsx)("span", {
				className: "l4-bt-meta",
				children: p
			})
		]
	});
}
// factory/ui/l4-selectors.js
function Bt(e) {
	if (!e) return "Bühne";
	try {
		return ot(e)?.name || e;
	} catch {
		return e;
	}
}
function Vt(e) {
	let t = 0, n = String(e || "");
	for (let e = 0; e < n.length; e += 1) t = (t << 5) - t + n.charCodeAt(e) | 0;
	return Math.abs(t).toString(36);
}
function Ht(e, t = 110) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n.length > t ? n.slice(0, t - 1).trimEnd() + "…" : n;
}
function Ut(e, t = []) {
	let n = [], r = Array.isArray(e?.threads) ? e.threads : [];
	for (let e of r) {
		let t = Array.isArray(e?.comments) ? e.comments : [], r = t.at(-1), i = r?.body || r?.text || r?.content || "";
		if (!i) continue;
		let a = r?.author || r?.role || "", o = e?.role && e.role !== a ? e.role : "Bühne";
		n.push({
			key: "board:" + (e.id || "") + ":" + t.length + ":" + Vt(i),
			from: Bt(a),
			to: Bt(o),
			text: Ht(i),
			kind: "note"
		});
	}
	for (let e of t || []) String(e?.type || "") === "job.delegated" && n.push({
		key: "delegated:" + (e.id || Vt(e.role + (e.task || ""))),
		from: "Orchestrator",
		to: Bt(e.role),
		text: Ht("Delegation: " + (e.task || e.summary || "Auftrag"), 90),
		kind: "order"
	});
	return n;
}
function Wt(e, t) {
	let n = new Map(e || []), r = t?.roles && typeof t.roles == "object" ? t.roles : {}, i = [];
	for (let [e, t] of Object.entries(r)) {
		let r = Number(t?.level || 0);
		if (!r) continue;
		let a = n.get(e);
		a !== void 0 && r > a && i.push({
			role: e,
			level: r
		}), n.set(e, r);
	}
	return {
		levels: n,
		raised: i
	};
}
// factory/web/Letters.jsx
var B = 8200, Gt = 500;
function Kt({ store: e }) {
	let t = C(e, (e) => e.board), n = C(e, (e) => e.boardLoaded), r = C(e, (e) => e.recentEvents), i = C(e, (e) => e.guild), a = (0, _.useRef)(/* @__PURE__ */ new Set()), o = (0, _.useRef)(!1), s = (0, _.useRef)(/* @__PURE__ */ new Set()), c = (0, _.useRef)(!1), l = (0, _.useRef)(/* @__PURE__ */ new Set()), [u, d] = (0, _.useState)([]), f = (e) => {
		if (e.length) {
			for (let t of e) {
				let e = setTimeout(() => {
					l.current.delete(e), d((e) => e.filter((e) => e.key !== t.key));
				}, B);
				l.current.add(e);
			}
			d((t) => [...t, ...e].slice(-6));
		}
	};
	return (0, _.useEffect)(() => {
		if (!n) return;
		let e = Ut(t, r);
		if (!o.current) {
			for (let t of e) a.current.add(t.key);
			o.current = !0;
			return;
		}
		let i = e.filter((e) => !a.current.has(e.key));
		for (let e of i) a.current.add(e.key);
		a.current.size > Gt && (a.current = new Set([...a.current].slice(-500))), f(i);
	}, [
		t,
		n,
		r
	]), (0, _.useEffect)(() => {
		if (!i) return;
		let e = (i.team || []).filter((e) => e?.latest?.status).map((e) => ({
			key: `guild:${e.id}:${e.latest.status}`,
			from: e.name,
			to: "du",
			text: e.latest.status,
			kind: "note"
		}));
		if (!c.current) {
			for (let t of e) s.current.add(t.key);
			c.current = !0;
			return;
		}
		let t = e.filter((e) => !s.current.has(e.key));
		for (let e of t) s.current.add(e.key);
		s.current.size > Gt && (s.current = new Set([...s.current].slice(-500))), f(t);
	}, [i]), (0, _.useEffect)(() => () => {
		for (let e of l.current) clearTimeout(e);
		l.current.clear();
	}, []), /* @__PURE__ */ (0, z.jsx)("div", {
		className: "l4-letter-layer",
		"aria-hidden": "true",
		children: u.map((e) => /* @__PURE__ */ (0, z.jsxs)("div", {
			className: "l4-letter is-" + e.kind,
			children: [
				/* @__PURE__ */ (0, z.jsx)("span", { className: "l4-letter-flap" }),
				/* @__PURE__ */ (0, z.jsxs)("span", {
					className: "l4-letter-route",
					children: [
						e.from,
						" ",
						/* @__PURE__ */ (0, z.jsx)("i", { children: "→" }),
						" ",
						e.to
					]
				}),
				/* @__PURE__ */ (0, z.jsx)("span", {
					className: "l4-letter-text",
					children: e.text
				})
			]
		}, e.key))
	});
}
// factory/web/TeamGrowth.jsx
function qt(e) {
	return (e?.skills || []).map((e) => e?.name).filter(Boolean).join(", ");
}
function Jt({ store: e }) {
	let t = C(e, (e) => e.guild), n = C(e, (e) => !!e.guildLoading), r = C(e, (e) => e.guildError || ""), i = t?.team || [], a = (0, _.useMemo)(() => me(i.map((e) => ({
		id: e.id,
		role: e.role
	}))), [i]), o = Number(t?.pool?.total || t?.identities?.length || 0);
	return t ? /* @__PURE__ */ (0, z.jsxs)("details", {
		className: "l4-team-growth",
		children: [/* @__PURE__ */ (0, z.jsxs)("summary", { children: [
			"Team · ",
			i.length,
			" aus ",
			o,
			/* @__PURE__ */ (0, z.jsx)("span", { children: " · XP + Router" })
		] }), /* @__PURE__ */ (0, z.jsxs)("div", {
			className: "l4-tg-list",
			children: [
				i.length ? /* @__PURE__ */ (0, z.jsxs)("div", {
					className: "l4-tg-row is-guild l4-tg-head",
					"aria-hidden": "true",
					children: [
						/* @__PURE__ */ (0, z.jsx)("span", { children: "Person" }),
						/* @__PURE__ */ (0, z.jsx)("span", { children: "Lv" }),
						/* @__PURE__ */ (0, z.jsx)("span", { children: "EP" }),
						/* @__PURE__ */ (0, z.jsx)("span", { children: "Score" })
					]
				}) : null,
				i.map((e) => {
					let t = Math.round(Number(e.score || 0) * 100), n = [
						e.reason,
						qt(e) ? `Skills: ${qt(e)}` : "",
						e.latest?.status
					].filter(Boolean).join("\n");
					return /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "l4-tg-row is-guild",
						title: n,
						children: [
							/* @__PURE__ */ (0, z.jsxs)("span", {
								className: "l4-tg-name",
								children: [
									/* @__PURE__ */ (0, z.jsx)("img", {
										className: "l4-tg-face",
										src: ue(a.get(e.id) || "runner"),
										alt: "",
										width: 15,
										height: 15,
										loading: "lazy",
										decoding: "async"
									}),
									/* @__PURE__ */ (0, z.jsx)("b", { children: e.name }),
									/* @__PURE__ */ (0, z.jsx)("small", { children: e.roleLabel || e.role })
								]
							}),
							/* @__PURE__ */ (0, z.jsxs)("span", { children: ["Lv ", e.level || 1] }),
							/* @__PURE__ */ (0, z.jsxs)("span", { children: [e.xp || 0, " EP"] }),
							/* @__PURE__ */ (0, z.jsx)("em", {
								"aria-label": `Gilden-Score ${t} von 100`,
								title: `Gilden-Score ${t} von 100${e.reason ? " · " + e.reason : ""}`,
								children: t
							})
						]
					}, e.id);
				}),
				i.length ? null : /* @__PURE__ */ (0, z.jsx)("div", {
					className: "l4-tg-empty",
					children: "Kein Team gewählt. Unter „Modelle“ auswählen; die Gilde bildet daraus Identitäten."
				})
			]
		})]
	}) : !r && !n ? null : /* @__PURE__ */ (0, z.jsxs)("details", {
		className: "l4-team-growth",
		children: [/* @__PURE__ */ (0, z.jsxs)("summary", { children: ["Team · ", r ? "nicht lesbar" : "lädt …"] }), /* @__PURE__ */ (0, z.jsxs)("div", {
			className: "l4-tg-empty",
			children: [r ? `Gilde nicht lesbar: ${String(r).slice(0, 120)} ` : "Gilde lädt …", r ? /* @__PURE__ */ (0, z.jsx)("button", {
				type: "button",
				className: "sb-guild-pin",
				onClick: () => e.loadGuild?.(),
				children: "Erneut laden"
			}) : null]
		})]
	});
}
// factory/web/StageIsland.jsx
function Yt({ store: e }) {
	let t = C(e, (e) => e.status?.board || {});
	return /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "legend",
		"aria-label": "Zustände der Zustellung",
		children: [
			/* @__PURE__ */ (0, z.jsxs)("span", { children: [
				/* @__PURE__ */ (0, z.jsx)("i", { className: "open" }),
				"zugestellt ",
				/* @__PURE__ */ (0, z.jsx)("b", {
					id: "lg-delivered",
					children: t.delivered || 0
				})
			] }),
			/* @__PURE__ */ (0, z.jsxs)("span", { children: [
				/* @__PURE__ */ (0, z.jsx)("i", { className: "fetched" }),
				"abgerufen ",
				/* @__PURE__ */ (0, z.jsx)("b", {
					id: "lg-fetched",
					children: t.fetched || 0
				})
			] }),
			/* @__PURE__ */ (0, z.jsxs)("span", { children: [
				/* @__PURE__ */ (0, z.jsx)("i", { className: "seen" }),
				"gelesen ",
				/* @__PURE__ */ (0, z.jsx)("b", {
					id: "lg-seen",
					children: t.seen || 0
				})
			] }),
			/* @__PURE__ */ (0, z.jsxs)("span", { children: [
				/* @__PURE__ */ (0, z.jsx)("i", { className: "done" }),
				"geantwortet ",
				/* @__PURE__ */ (0, z.jsx)("b", {
					id: "lg-done",
					children: t.done || 0
				})
			] })
		]
	});
}
function Xt({ store: e }) {
	let { jobs: t, runningJobs: n, recentEvents: r } = C(e, (e) => ({
		jobs: e.status?.jobs || [],
		runningJobs: e.status?.runningJobs || [],
		recentEvents: e.recentEvents || []
	})), i = n.length ? t.find((e) => e.id === n[0].id) || n[0] : t.find((e) => e.state === "running" || e.state === "waiting") || null, a = r.length ? r[r.length - 1] : null, o = i ? null : t.find((e) => e.state === "complete" || e.state === "failed"), s = !!i, c = i?.role || a?.role || o?.role || "", l = c ? ot(c) : null, u = String(a?.type || ""), d = i ? vt(i) : null, f = it({
		activeJob: i,
		latestEvent: a,
		recentCompleted: o,
		actorName: l?.name || c,
		phaseLabel: d?.label || "",
		taskShort: pt((i || o)?.task, 34),
		nowMs: Date.now()
	}), p = f.tagText, m = u.startsWith("routing.") ? " is-warn" : s ? " is-live" : "", h = f.summary;
	return /* @__PURE__ */ (0, z.jsxs)("button", {
		type: "button",
		className: "live-activity-card" + (s ? " is-live" : ""),
		onClick: () => {
			i?.id ? e.openJobDossier(i.id).catch(() => {}) : o?.id ? e.openJobDossier(o.id).catch(() => {}) : e.setMonitorTab("trace");
		},
		title: h,
		children: [
			/* @__PURE__ */ (0, z.jsx)("span", {
				className: "la-orb",
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ (0, z.jsxs)("span", {
				className: "la-copy",
				children: [/* @__PURE__ */ (0, z.jsxs)("span", {
					className: "la-kicker",
					children: ["Live-Aktivität", /* @__PURE__ */ (0, z.jsx)("span", {
						className: "la-pill" + m,
						children: p
					})]
				}), /* @__PURE__ */ (0, z.jsx)("span", {
					className: "la-text",
					children: h
				})]
			}),
			/* @__PURE__ */ (0, z.jsxs)("span", {
				className: "la-bars",
				"aria-hidden": "true",
				children: [
					/* @__PURE__ */ (0, z.jsx)("i", {}),
					/* @__PURE__ */ (0, z.jsx)("i", {}),
					/* @__PURE__ */ (0, z.jsx)("i", {}),
					/* @__PURE__ */ (0, z.jsx)("i", {})
				]
			})
		]
	});
}
function Zt({ store: e }) {
	let { status: t, routing: n, board: r, connection: i, healthFilter: a } = C(e, (e) => ({
		status: e.status,
		routing: e.routing,
		board: e.board,
		connection: e.connection,
		healthFilter: e.healthFilter
	}), y), o = Mt(t || {
		jobs: [],
		agents: []
	}, n || { keys: [] }, r || { threads: [] }, { connection: i }).swarmHealth;
	return /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "swarm-health-card",
		id: "swarm-health-hud",
		"data-overall": o.overall,
		"aria-label": "Team-Status",
		children: [/* @__PURE__ */ (0, z.jsxs)("div", {
			className: "sh-head",
			children: [
				/* @__PURE__ */ (0, z.jsx)("span", {
					className: "sh-orb sh-" + o.overall,
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ (0, z.jsx)("span", {
					className: "sh-title",
					children: "Team-Status"
				}),
				/* @__PURE__ */ (0, z.jsx)("span", {
					className: "sh-overall sh-" + o.overall,
					children: o.overallLabel
				}),
				a ? /* @__PURE__ */ (0, z.jsx)("button", {
					type: "button",
					className: "sh-filter-reset",
					onClick: () => e.setHealthFilter(a),
					title: "Hervorhebung zurücksetzen",
					children: "Alle"
				}) : null,
				/* @__PURE__ */ (0, z.jsxs)("span", {
					className: "sh-score",
					children: [o.score, "%"]
				})
			]
		}), /* @__PURE__ */ (0, z.jsx)("div", {
			className: "sh-states",
			role: "group",
			"aria-label": "Zustände der Gefährten",
			children: wt.map((t) => {
				let n = o.counts[t.id] || 0, r = a === t.id;
				return /* @__PURE__ */ (0, z.jsxs)("button", {
					type: "button",
					className: "sh-chip sh-state-" + t.id + (r ? " is-on" : "") + (n === 0 ? " is-empty" : ""),
					"aria-pressed": r,
					onClick: () => e.setHealthFilter(t.id),
					title: `${t.label}: ${n} Gefährte${n === 1 ? "" : "n"} (Klick zum Hervorheben)`,
					children: [
						/* @__PURE__ */ (0, z.jsx)("span", {
							className: "sh-pulse-dot sh-state-" + t.id,
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, z.jsx)("span", {
							className: "sh-chip-label",
							children: t.label
						}),
						/* @__PURE__ */ (0, z.jsx)("b", {
							className: "sh-chip-count",
							children: n
						})
					]
				}, t.id);
			})
		})]
	});
}
var Qt = _.memo(function({ store: e, stageBridge: t }) {
	let n = (0, _.useRef)(null), r = (0, _.useRef)({
		graphSig: "",
		lastFxBatchKey: ""
	});
	return (0, _.useEffect)(() => {
		let i = n.current;
		if (!i || !t) return;
		t.resetGraphDiffCache?.();
		let a = (e) => {
			let n = {
				...r.current,
				focusAgent: e.focusAgent,
				focusKey: e.focusKey,
				healthFilter: e.healthFilter,
				qualityTier: e.qualityTier,
				reducedMotion: e.reducedMotion,
				connection: e.connection,
				recentEvents: e.recentEvents,
				projectionHints: e.projectionHints,
				projectionBatchKey: e.projectionBatchKey,
				teamSlots: e.teamSlots,
				progression: e.progression,
				schedulerActive: e.schedulerActive
			};
			t.renderGraph(e.status || {
				jobs: [],
				agents: []
			}, e.routing || { keys: [] }, e.board || { threads: [] }, n), r.current.graphSig = n.graphSig, r.current.lastFxBatchKey = n.lastFxBatchKey;
		};
		a(e.selectors.stage(e.getState()));
		let o = e.subscribeSelector(e.selectors.stage, (e) => a(e), y), s = (t) => {
			if (t.target.closest?.("[data-open-router]")) {
				e.setStageView?.("router");
				return;
			}
			let n = t.target.closest?.("[data-agent]");
			n && e.openAgentDossier(n.dataset.agent, null).catch((t) => e.showToast("Agent nicht lesbar: " + t.message));
		}, c = (n) => {
			if (n.key === "Escape") {
				t.setPointerTarget?.(null);
				return;
			}
			if (n.key !== "Enter" && n.key !== " ") return;
			if (n.target.closest?.("[data-open-router]")) {
				n.preventDefault(), e.setStageView?.("router");
				return;
			}
			let r = n.target.closest?.("[data-agent]");
			r && (n.preventDefault(), e.openAgentDossier(r.dataset.agent, null).catch((t) => e.showToast("Agent nicht lesbar: " + t.message)));
		}, l = (e) => {
			let n = e.target.closest?.("[data-agent]");
			n && t.setPointerTarget?.(n.dataset.agent);
		}, u = (e) => {
			let n = e.target.closest?.("[data-agent]");
			n && e.relatedTarget?.closest?.("[data-agent]") !== n && t.setPointerTarget?.(null);
		}, d = () => {
			t.setPointerTarget?.(null);
		}, f = (e) => {
			let n = e.target.closest?.("[data-agent]");
			n && t.setPointerTarget?.(n.dataset.agent);
		}, p = (e) => {
			let n = e.target.closest?.("[data-agent]");
			n && e.relatedTarget?.closest?.("[data-agent]") !== n && t.setPointerTarget?.(null);
		};
		return i.addEventListener("click", s), i.addEventListener("keydown", c), i.addEventListener("pointerover", l), i.addEventListener("pointerout", u), i.addEventListener("pointerleave", d), i.addEventListener("focusin", f), i.addEventListener("focusout", p), () => {
			o(), t.setPointerTarget?.(null), i.removeEventListener("click", s), i.removeEventListener("keydown", c), i.removeEventListener("pointerover", l), i.removeEventListener("pointerout", u), i.removeEventListener("pointerleave", d), i.removeEventListener("focusin", f), i.removeEventListener("focusout", p);
		};
	}, [e, t]), /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "netwrap",
		children: [/* @__PURE__ */ (0, z.jsxs)("svg", {
			ref: n,
			id: "graph",
			viewBox: "0 0 1060 560",
			preserveAspectRatio: "xMidYMid meet",
			role: "img",
			"aria-label": "Netzwerk aus Agenten, Daemon und Provider",
			children: [
				/* @__PURE__ */ (0, z.jsx)("g", { id: "bg-layer" }),
				/* @__PURE__ */ (0, z.jsx)("g", { id: "graph-layer" }),
				/* @__PURE__ */ (0, z.jsx)("g", { id: "fx-layer" })
			]
		}), /* @__PURE__ */ (0, z.jsx)(Kt, { store: e })]
	});
}, () => !0);
function $t({ store: e }) {
	let { progression: t, teamSlots: n } = C(e, (e) => ({
		progression: e.progression,
		teamSlots: e.teamSlots
	}), y), r = Ct(t, n), i = {
		calibrated_baseline: {
			label: "Basis: Geeicht",
			title: "Geeichte Baseline aktiv"
		},
		default_baseline: {
			label: "Basis: lokal",
			title: "Lokale Baseline aktiv"
		}
	}[r.calibrationBasis] || {
		label: "Basis: unbekannt",
		title: "Baseline unbekannt"
	}, a = i.label;
	return /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "stage-skill-hud",
		id: "swarm-skill-hud",
		title: `Schwellen: ${(r.thresholds || []).join(" / ")} · ${i.title}`,
		children: [
			/* @__PURE__ */ (0, z.jsx)("span", {
				className: "baseline-pill",
				children: a
			}),
			/* @__PURE__ */ (0, z.jsxs)("span", { children: ["Talente ", /* @__PURE__ */ (0, z.jsx)("b", { children: r.skillsCount })] }),
			/* @__PURE__ */ (0, z.jsxs)("span", { children: ["⚡ Meisterkräfte ", /* @__PURE__ */ (0, z.jsx)("b", { children: r.secretPowers })] }),
			r.xpPenalties > 0 || r.redemptionBonuses > 0 ? /* @__PURE__ */ (0, z.jsxs)("span", { children: [
				r.xpPenalties > 0 ? /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: ["−EP ", /* @__PURE__ */ (0, z.jsx)("b", { children: r.xpPenalties })] }) : null,
				r.xpPenalties > 0 && r.redemptionBonuses > 0 ? " · " : null,
				r.redemptionBonuses > 0 ? /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: ["+Bonus ", /* @__PURE__ */ (0, z.jsx)("b", { children: r.redemptionBonuses })] }) : null
			] }) : null,
			r.fusionReadyAgents > 0 ? /* @__PURE__ */ (0, z.jsxs)("span", {
				className: "is-fuse-hot",
				children: [
					"⚡ ",
					/* @__PURE__ */ (0, z.jsx)("b", { children: r.fusionReadyAgents }),
					" verschmelzbar"
				]
			}) : null
		]
	});
}
function en({ store: e, stageView: t }) {
	return /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "stage-view-switch",
		role: "tablist",
		"aria-label": "Bühnenansicht",
		children: [/* @__PURE__ */ (0, z.jsx)("button", {
			type: "button",
			id: "stage-view-swarm",
			role: "tab",
			"aria-selected": t === "swarm",
			className: "stage-view-btn" + (t === "swarm" ? " on" : ""),
			onClick: () => e.setStageView?.("swarm"),
			children: "Gilde"
		}), /* @__PURE__ */ (0, z.jsx)("button", {
			type: "button",
			id: "stage-view-router",
			role: "tab",
			"aria-selected": t === "router",
			className: "stage-view-btn" + (t === "router" ? " on" : ""),
			onClick: () => e.setStageView?.("router"),
			children: "Routing"
		})]
	});
}
function tn({ store: e, stageBridge: t }) {
	let n = C(e, (e) => e.stageView || "swarm");
	return (0, _.useEffect)(() => {
		n !== "swarm" && t?.setPointerTarget?.(null);
	}, [n, t]), /* @__PURE__ */ (0, z.jsxs)("section", {
		className: "panel net",
		id: "p-net",
		children: [
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "phead stage-hud",
				children: [
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "stage-hud-left",
						children: [/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "stage-title-pill",
							children: [/* @__PURE__ */ (0, z.jsx)("span", {
								className: "stage-title-dot",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, z.jsx)("h2", { children: n === "router" ? "Routing" : "Bühne" })]
						}), /* @__PURE__ */ (0, z.jsx)(en, {
							store: e,
							stageView: n
						})]
					}),
					n === "swarm" ? /* @__PURE__ */ (0, z.jsx)(Yt, { store: e }) : null,
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "stage-hud-right",
						children: [/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "pact",
							children: [
								/* @__PURE__ */ (0, z.jsx)("button", {
									className: "ghost",
									id: "config",
									type: "button",
									title: "Rüstkammer: Provider und Modelle konfigurieren",
									onClick: () => e.openConfigDossier(null, "config").catch((t) => e.showToast("Modelle nicht lesbar: " + t.message)),
									children: "Modelle"
								}),
								/* @__PURE__ */ (0, z.jsx)("button", {
									className: "ghost",
									id: "hist",
									type: "button",
									title: "Veteranen: Chronik der Läufe",
									onClick: () => e.openHistoryDossier("hist").catch((t) => e.showToast("Verlauf nicht lesbar: " + t.message)),
									children: "Verlauf"
								}),
								/* @__PURE__ */ (0, z.jsx)("button", {
									className: "ghost",
									id: "perf-open",
									type: "button",
									title: "Puls: Leistung und Qualitätsstufen",
									onClick: () => e.openPerfDossier("perf-open"),
									children: "Leistung"
								})
							]
						}), /* @__PURE__ */ (0, z.jsx)("span", {
							className: "hint",
							children: /* @__PURE__ */ (0, z.jsx)("span", {
								id: "net-hint",
								children: "bereit"
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, z.jsx)("div", {
				className: "stage-pane" + (n === "swarm" ? "" : " is-hidden"),
				children: /* @__PURE__ */ (0, z.jsx)(Qt, {
					store: e,
					stageBridge: t
				})
			}),
			n === "router" ? /* @__PURE__ */ (0, z.jsx)("div", {
				className: "stage-pane",
				children: /* @__PURE__ */ (0, z.jsx)(Lt, { store: e })
			}) : null,
			n === "swarm" ? /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "stage-bottom-hud",
				children: [
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "stage-bottom-meta",
						children: [/* @__PURE__ */ (0, z.jsx)(Xt, { store: e }), /* @__PURE__ */ (0, z.jsx)($t, { store: e })]
					}),
					/* @__PURE__ */ (0, z.jsx)(Zt, { store: e }),
					/* @__PURE__ */ (0, z.jsx)(Jt, { store: e })
				]
			}) : null,
			/* @__PURE__ */ (0, z.jsx)(zt, { store: e })
		]
	});
}
// factory/web/Avatar.jsx
function nn({ role: e, size: t = 22 }) {
	let n = String(e ?? ""), r = fe(n);
	return /* @__PURE__ */ (0, z.jsx)("span", {
		className: "avatar" + (t < 22 ? " sm" : ""),
		style: {
			"--ring": r,
			width: `${t}px`,
			height: `${t}px`
		},
		title: n,
		children: /* @__PURE__ */ (0, z.jsx)("img", {
			src: de(n),
			alt: "",
			width: t,
			height: t,
			loading: "lazy",
			decoding: "async"
		})
	});
}
// factory/web/OrchestratorChatPanel.jsx
var rn = [
	"Status & offene Aufgaben im Projekt zusammenfassen",
	"Codebase auf Risiken prüfen und Review delegieren",
	"Nächsten Umsetzungsschritt planen und verteilen"
];
function an(e) {
	let t = String(e || "");
	return t.length >= 16 ? t.slice(11, 16) : "jetzt";
}
function on({ store: e }) {
	let { jobs: t, missions: n, events: r, recentEvents: i, sessions: a, selectedSessionId: o, optimisticChat: s, progression: c, intakePreview: l } = C(e, e.selectors.orchestratorChat), { activeRailTab: u } = C(e, e.selectors.layout), [d, f] = (0, _.useState)(""), [p, m] = (0, _.useState)(""), [h, g] = (0, _.useState)(!1), [v, y] = (0, _.useState)(!1), [S, w] = (0, _.useState)(!1), [T, E] = (0, _.useState)(null), [D, O] = (0, _.useState)(!1), [k, A] = (0, _.useState)(0), [j, ee] = (0, _.useState)({
		pending: [],
		grants: [],
		contracts: []
	}), M = (0, _.useRef)(null), N = (0, _.useRef)(!0), P = (0, _.useRef)(0), F = (0, _.useRef)(""), te = S && T === null && !D, ne = async () => {
		if (!o || S) ee({
			pending: [],
			grants: [],
			contracts: []
		});
		else try {
			let t = "?sessionId=" + encodeURIComponent(o), [n, r] = await Promise.all([e.api("/api/permissions" + t).catch(() => ({
				pending: [],
				grants: []
			})), e.api("/api/contract-requests" + t).catch(() => ({ requests: [] }))]);
			ee({
				pending: n.pending || [],
				grants: n.grants || [],
				contracts: (r.requests || []).filter((e) => e.status === "pending")
			});
		} catch {}
	};
	(0, _.useEffect)(() => {
		if (ne(), !o) return;
		let e = setInterval(() => {
			ne();
		}, 6e3);
		return () => clearInterval(e);
	}, [o, S]);
	let re = async (t, n, r = "once") => {
		try {
			await e.api("/api/permissions/" + encodeURIComponent(t) + "/decision", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					decision: n,
					scope: r
				})
			}), e.showToast(n === "allow" ? r === "always" ? "dauerhaft erlaubt" : "einmal erlaubt" : "abgelehnt"), await ne();
		} catch (t) {
			e.showToast("Freigabe fehlgeschlagen: " + t.message);
		}
	}, ie = async (t, n) => {
		try {
			await e.api("/api/contract-requests/" + encodeURIComponent(t) + "/decision", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ decision: n })
			}), e.showToast(n === "allow" ? "Arbeitsregel angepasst" : "Anpassung abgelehnt"), await e.refreshAll(), await ne();
		} catch (t) {
			e.showToast("Entscheidung fehlgeschlagen: " + t.message);
		}
	}, ae = a.find((e) => e.id === o) || null, oe = S ? "" : o, se = S ? T || [] : t, ce = (0, _.useMemo)(() => oe ? se.filter((e) => e.sessionId === oe) : se, [se, oe]), le = (0, _.useMemo)(() => new Set(ce.map((e) => e.id)), [ce]), ue = (e, t) => !oe || t && String(t) === oe ? !0 : !!(e && le.has(e)), de = (0, _.useMemo)(() => ce.filter((e) => e.role === "orchestrator" && String(e.jobKind || "work") !== "skill_outjob"), [ce]), fe = (0, _.useMemo)(() => ce.filter((e) => e.role !== "orchestrator" && !e.parentId && String(e.jobKind || "work") !== "skill_outjob"), [ce]), pe = (0, _.useMemo)(() => de.slice(0, 14).reverse(), [de]), me = (0, _.useMemo)(() => fe.slice(0, 8).reverse(), [fe]), I = (0, _.useMemo)(() => x(ce, oe, { allowAny: S }), [
		ce,
		S,
		oe
	]), L = !S && o && n?.current && n.current.sessionId === o ? n.current : null, he = (0, _.useMemo)(() => {
		if (te) return [];
		let e = /* @__PURE__ */ new Map();
		for (let t of ce) b.has(t.state) && String(t.jobKind || "work") !== "skill_outjob" && (e.has(t.role) || e.set(t.role, t));
		return [...e.values()].slice(0, 6);
	}, [ce, te]), ge = (0, _.useMemo)(() => {
		if (S) return {
			pct: 0,
			label: I ? "Aktiv" : "Gesamtansicht",
			goal: "Gesamtansicht über alle Sessions — nur lesend. Für Aufträge eine Session wählen."
		};
		if (!o) return {
			pct: 0,
			label: "Gesamtansicht",
			goal: "Keine Session gewählt — Fragen laufen direkt, Aufträge legen eine Session an."
		};
		if (!L) return {
			pct: 0,
			label: "Bereit",
			goal: "Direktkanal zu Kuro bereit — Auftrag oder Frage senden."
		};
		let e = L.stages || [], t = e.filter((e) => e.state === "complete").length, n = e.some((e) => e.state === "running"), r = e.length ? Math.round((t + (n ? .5 : 0)) / e.length * 100) : L.state === "complete" ? 100 : 18, i = L.state === "blocked" ? "Blockiert" : L.state === "complete" ? "Fertig" : "Aktiv";
		return {
			pct: Math.max(0, Math.min(100, r)),
			label: i,
			goal: String(L.goal || "").replace(/\s+/g, " ").trim() || "Mission aktiv"
		};
	}, [
		L,
		S,
		I,
		o
	]), _e = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of ce) {
			if (!t.parentId || String(t.jobKind || "work") === "skill_outjob") continue;
			let n = e.get(t.parentId) || [];
			n.push(t), e.set(t.parentId, n);
		}
		return e;
	}, [ce]), ve = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of ce) String(t.jobKind || "work") === "skill_outjob" && t.sourceJobId && (e.has(t.sourceJobId) || e.set(t.sourceJobId, t));
		return e;
	}, [ce]), ye = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of c?.recentImpulses || []) ue(t?.jobId, t?.sessionId) && t?.jobId && !e.has(t.jobId) && e.set(t.jobId, t);
		for (let t of [...i, ...r]) {
			if (!String(t?.type || "").startsWith("skill.") || t.type === "skill.activated" || t.type === "skill.outjob.start" || t.type === "skill.outjob.queued") continue;
			let n = t.payload && typeof t.payload == "object" ? t.payload : t;
			ue(n.jobId, n.sessionId || t.sessionId) && n.jobId && n.summary && !e.has(n.jobId) && e.set(n.jobId, {
				jobId: n.jobId,
				summary: n.summary,
				action: t.type.replace("skill.", ""),
				skillName: n.skillName
			});
		}
		return e;
	}, [
		c,
		i,
		r,
		oe,
		le
	]), R = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of ce) Array.isArray(t.activatedSkills) && t.activatedSkills.length && e.set(t.id, t.activatedSkills);
		for (let t of [...i, ...r]) {
			if (t?.type !== "skill.activated") continue;
			let n = t.payload && typeof t.payload == "object" ? t.payload : t;
			if (!ue(n.jobId, n.sessionId || t.sessionId) || !n.jobId || !n.skillName) continue;
			let r = e.get(n.jobId) || [];
			r.some((e) => e.skillName === n.skillName) || e.set(n.jobId, [...r, n]);
		}
		return e;
	}, [
		ce,
		i,
		r,
		oe,
		le
	]), be = (0, _.useMemo)(() => {
		let e = [], t = /* @__PURE__ */ new Set();
		for (let n of pe) {
			let r = n.createdAt || "", i = String(n.task || "").trim();
			i && (t.add(i.toLowerCase()), e.push({
				id: `u-${n.id}`,
				who: "user",
				text: i,
				time: an(r),
				sortKey: r || n.id,
				jobId: n.id
			}));
			let a = _e.get(n.id) || [], o = b.has(n.state), s = String(n.resultPreview || n.contract?.summary || n.error || (o ? "Koordiniert den Auftrag." : "Kein Ergebnisbericht.")).trim(), c = o ? null : ye.get(n.id) || null, l = ve.get(n.id) || null, u = R.get(n.id) || [];
			e.push({
				id: `k-${n.id}`,
				who: "kuro",
				role: "orchestrator",
				authorName: "Kuro",
				authorRole: "Orchestrator",
				tag: vt(n).label,
				text: s,
				learningNote: c?.summary || (l?.state === "running" ? "⚒ Skill-Schmiede Outjob läuft…" : null),
				activatedSkills: u,
				state: n.state || "queued",
				exit: n.exit,
				time: an(n.finishedAt || n.createdAt),
				sortKey: (n.finishedAt || r || n.id) + "~1",
				jobId: n.id
			});
			for (let t of a.slice(0, 4)) {
				let r = ot(t.role), i = String(t.resultPreview || t.contract?.summary || t.error || (b.has(t.state) ? "Noch kein Zwischenbericht." : "Ohne Ergebnisbericht.")).trim(), a = t.state === "complete" && ye.get(t.id) || null, o = ve.get(t.id) || null, s = R.get(t.id) || [];
				e.push({
					id: `c-${t.id}`,
					who: "agent",
					role: t.role,
					authorName: r.name,
					authorRole: r.role,
					tag: vt(t).label,
					text: i,
					learningNote: a?.summary || (o?.state === "running" ? "⚒ Skill-Schmiede Outjob läuft…" : null),
					activatedSkills: s,
					state: t.state || "queued",
					time: an(t.finishedAt || t.createdAt),
					sortKey: (t.finishedAt || t.createdAt || n.id) + "~2",
					jobId: t.id
				});
			}
		}
		for (let t of me) {
			let n = ot(t.role), r = t.state === "complete" && ye.get(t.id) || null, i = ve.get(t.id) || null, a = R.get(t.id) || [];
			e.push({
				id: `s-${t.id}`,
				who: "agent",
				role: t.role,
				authorName: n.name,
				authorRole: n.role,
				tag: vt(t).label,
				text: String(t.resultPreview || t.contract?.summary || t.error || t.task || "Auftrag").trim(),
				learningNote: r?.summary || (i?.state === "running" ? "⚒ Skill-Schmiede Outjob läuft…" : null),
				activatedSkills: a,
				state: t.state || "queued",
				time: an(t.finishedAt || t.createdAt),
				sortKey: (t.finishedAt || t.createdAt || t.id) + "~1",
				jobId: t.id
			});
		}
		let n = [...i, ...r], a = /* @__PURE__ */ new Set();
		for (let r of n) {
			if (!r || a.has(r.id)) continue;
			a.add(r.id);
			let n = String(r.type || ""), i = r.payload && typeof r.payload == "object" ? r.payload : r;
			if ((n !== "user.message" || ue(i.jobId || r.jobId || null, i.sessionId || r.sessionId)) && n === "user.message" && (i.body || i.message || i.text)) {
				let n = String(i.body || i.message || i.text).trim();
				if (!n || t.has(n.toLowerCase())) continue;
				t.add(n.toLowerCase()), e.push({
					id: `ev-u-${r.id}`,
					who: "user",
					text: n,
					time: an(r.t),
					sortKey: r.t || String(r.id),
					jobId: r.jobId || i.jobId || null
				});
			}
		}
		let o = L?.reports || [];
		for (let t of o.slice(-6)) t?.body && e.push({
			id: `rep-${t.id || t.createdAt || t.stage}`,
			who: "kuro",
			role: "orchestrator",
			authorName: "Kuro",
			authorRole: "Orchestrator",
			text: t.body,
			tag: t.stage ? `Stufe ${t.stage}` : "Bericht",
			state: "running",
			time: an(t.createdAt),
			sortKey: t.createdAt || ""
		});
		let l = /* @__PURE__ */ new Set(), u = (t) => {
			if (!t || !t.dialogue || !ue(t.jobId || t.refId || null, t.sessionId)) return;
			let n = `${t.jobId || t.refId || ""}:${t.patternKey || ""}:${t.xpDelta || 0}`;
			if (l.has(n)) return;
			l.add(n);
			let r = Number(t.xpDelta || 0) < 0, i = ot(t.role || "editor"), a = r ? "orchestrator" : t.role || "orchestrator", o = ot(a);
			e.push({
				id: `xpd-${t.id || n}`,
				who: a === "orchestrator" ? "kuro" : "agent",
				role: a,
				authorName: r ? "Kuro" : i.name,
				authorRole: r ? `Rüge an ${i.name}` : o.role,
				tag: r ? `${t.xpDelta} XP` : `+${t.xpDelta} Bonus-XP`,
				text: t.dialogue,
				xpKind: r ? "penalty" : "bonus",
				xpTech: `${t.patternLabel || t.patternKey || "Muster"}${t.streak ? ` · Serie ×${t.streak}` : ""}`,
				time: an(t.createdAt),
				sortKey: (t.createdAt || "zzzz") + "~3",
				jobId: t.jobId || t.refId || null
			});
		};
		for (let e of c?.recentDialogues || []) u(e);
		for (let t of [...i, ...r]) {
			let n = String(t?.type || "");
			if (n === "progression.xp_penalty" || n === "progression.xp_bonus") {
				let e = t.payload && typeof t.payload == "object" ? t.payload : t;
				u({
					id: `ev-${t.id}`,
					role: e.role,
					xpDelta: e.xpDelta,
					dialogue: e.dialogue || e.summary,
					patternKey: e.patternKey,
					patternLabel: e.patternLabel,
					streak: e.streak,
					jobId: e.jobId || t.jobId,
					sessionId: e.sessionId || t.sessionId || null,
					createdAt: t.t
				});
			} else if (n === "skill.escalated" || n === "skill.forgotten") {
				let r = t.payload && typeof t.payload == "object" ? t.payload : t;
				if (!ue(r.jobId || t.jobId || null, r.sessionId || t.sessionId)) continue;
				let i = ot(r.role || "editor"), a = n === "skill.forgotten";
				e.push({
					id: `ske-${t.id}`,
					who: a ? "kuro" : "agent",
					role: a ? "orchestrator" : r.role || "editor",
					authorName: a ? "Kuro" : i.name,
					authorRole: a ? `Skill-Prüfung · ${i.name}` : i.role,
					tag: a ? "Skill vergessen" : "Skill-Eskalation",
					text: r.summary || `${i.name}: ${r.skillName || "Skill"}`,
					xpKind: a ? "penalty" : "bonus",
					time: an(t.t),
					sortKey: (t.t || "zzzz") + "~4",
					jobId: r.jobId || t.jobId || null
				});
			}
		}
		for (let n of S ? [] : s) n?.body && (n.who === "kuro" ? e.push({
			id: n.id,
			who: "kuro",
			role: "orchestrator",
			authorName: "Kuro",
			authorRole: "Orchestrator",
			tag: "Direkt",
			text: n.body,
			state: "complete",
			time: an(n.createdAt),
			sortKey: n.createdAt || "zzzz"
		}) : n.status === "sent" && t.has(n.body.toLowerCase()) || e.push({
			id: n.id,
			who: "user",
			text: n.body,
			time: an(n.createdAt),
			sortKey: n.createdAt || "zzzz",
			pending: n.status === "sending",
			error: n.error || null
		}));
		return e.sort((e, t) => String(e.sortKey).localeCompare(String(t.sortKey)));
	}, [
		pe,
		me,
		_e,
		ve,
		R,
		i,
		r,
		L,
		s,
		ye,
		c,
		oe,
		le,
		S
	]), we = S && !!o, Te = Ce(d, p), Oe = l?.text === Te ? l.lane : void 0, ke = xe({
		lane: Oe,
		live: !!I
	}), Ae = Se(Oe), je = () => {
		let e = M.current;
		e && (e.scrollTop = e.scrollHeight, N.current = !0, A(0));
	}, Me = () => {
		let e = Ee(M.current);
		N.current = e, e && A(0);
	};
	(0, _.useEffect)(() => {
		let e = M.current;
		if (!e) return;
		let t = `${o}|${S}`, n = P.current, r = F.current !== t;
		if (F.current = t, P.current = be.length, r) {
			N.current = !0, A(0), e.scrollTop = e.scrollHeight;
			return;
		}
		if (be.length <= n) return;
		let i = be.length - n;
		N.current ? e.scrollTop = e.scrollHeight : A((e) => De(e, i));
	}, [
		be.length,
		o,
		S
	]), (0, _.useEffect)(() => {
		w(!1), A(0);
	}, [o]), (0, _.useEffect)(() => {
		S || e.previewIntake?.(Te);
	}, [
		Te,
		S,
		e
	]), (0, _.useEffect)(() => {
		if (!S) {
			E(null), O(!1);
			return;
		}
		let t = !0, n = () => {
			e.api("/api/status").then((e) => {
				t && (E(Array.isArray(e?.jobs) ? e.jobs : []), O(!1));
			}).catch(() => {
				t && O(!0);
			});
		};
		n();
		let r = setInterval(n, 5e3);
		return () => {
			t = !1, clearInterval(r);
		};
	}, [S, e]), (0, _.useEffect)(() => {
		u === "chat" && je();
	}, [u]);
	let Ne = async (t) => {
		let n = String(t || "").trim();
		if (!n || v || we) return;
		let r = Ce(n, p);
		y(!0), f(""), m(""), g(!1);
		try {
			await e.sendOrchestratorChat(r);
		} finally {
			y(!1);
		}
	};
	return /* @__PURE__ */ (0, z.jsxs)("section", {
		className: "panel orch-chat",
		id: "p-orch-chat",
		"aria-label": "Direkt-Chat mit dem Orchestrator",
		children: [
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "orch-mission-pin",
				children: [
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "orch-pin-top",
						children: [
							/* @__PURE__ */ (0, z.jsx)("span", {
								className: "orch-pin-star",
								"aria-hidden": "true",
								children: "★"
							}),
							/* @__PURE__ */ (0, z.jsx)("h2", {
								className: "orch-pin-title",
								children: L ? `Mission: ${pt(L.scope || L.goal, 80)}` : "Orchestrator · Kuro"
							}),
							/* @__PURE__ */ (0, z.jsx)("span", {
								className: "orch-pin-badge" + (L?.state === "blocked" ? " is-bad" : I ? " is-live" : ""),
								id: "orch-chat-status",
								children: I ? `Aktiv · ${S || !ae ? "alle Sessions" : pt(ae.name, 14)}` : ge.label
							}),
							I && !we ? /* @__PURE__ */ (0, z.jsx)("button", {
								className: "ghost orch-stop-btn",
								type: "button",
								onClick: async () => {
									if (I && !we && globalThis.confirm?.("Laufenden Orchestrator abbrechen?")) try {
										await e.cancelMissionJob(I.id);
									} catch (t) {
										e.showToast("Fehler: " + t.message);
									}
								},
								children: "Stopp"
							}) : null
						]
					}),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "orch-pin-goal",
						title: ge.goal,
						children: ["Ziel: ", pt(ge.goal, 170)]
					}),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "orch-scope-line",
						children: [
							/* @__PURE__ */ (0, z.jsx)("span", {
								className: "orch-scope-kicker",
								children: "Bereich"
							}),
							o ? /* @__PURE__ */ (0, z.jsx)("button", {
								type: "button",
								className: "orch-scope-btn" + (S ? " is-all" : ""),
								onClick: () => w((e) => !e),
								title: S ? "Zurück auf die gewählte Session" : "Alle Sessions anzeigen — lesend, ohne Aufträge zu starten",
								children: S ? "Gesamtansicht · alle Sessions" : `Session · ${pt(ae?.name || "gewählt", 30)}`
							}) : /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [/* @__PURE__ */ (0, z.jsx)("span", {
								className: "orch-scope-static",
								children: "Gesamtansicht · keine Session"
							}), /* @__PURE__ */ (0, z.jsx)("button", {
								type: "button",
								className: "ghost orch-scope-btn",
								onClick: () => {
									e.setRailTab("monitor"), e.setMonitorTab("sessions");
								},
								children: "Session wählen"
							})] }),
							we ? /* @__PURE__ */ (0, z.jsx)("span", {
								className: "orch-scope-warn",
								children: "nur lesend"
							}) : null,
							S && D ? /* @__PURE__ */ (0, z.jsx)("span", {
								className: "orch-scope-warn",
								children: "Status nicht lesbar — unvollständig"
							}) : null
						]
					}),
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "orch-presence",
						"aria-label": "Anwesende Agenten",
						children: he.length ? he.map((e) => {
							let t = ot(e.role);
							return /* @__PURE__ */ (0, z.jsxs)("span", {
								className: "orch-presence-chip",
								title: `${t.name} · ${e.task || e.role}`,
								children: [
									/* @__PURE__ */ (0, z.jsx)(nn, {
										role: e.role,
										size: 20
									}),
									/* @__PURE__ */ (0, z.jsx)("b", { children: t.name }),
									/* @__PURE__ */ (0, z.jsx)("em", { children: vt(e).label })
								]
							}, e.id);
						}) : /* @__PURE__ */ (0, z.jsx)("span", {
							className: "orch-presence-empty",
							children: te ? "Status wird geladen …" : S ? "Keine laufenden Läufe in der Gesamtansicht" : "Büro still · Kuro wartet auf den nächsten Auftrag"
						})
					}),
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "orch-pin-track",
						"aria-label": `Fortschritt ${ge.pct}%`,
						children: /* @__PURE__ */ (0, z.jsx)("i", { style: { width: `${Math.max(L ? 10 : 0, ge.pct)}%` } })
					})
				]
			}),
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "orch-feed",
				ref: M,
				id: "orch-feed",
				onScroll: Me,
				children: [
					te ? /* @__PURE__ */ (0, z.jsx)("div", {
						className: "orch-welcome",
						role: "status",
						children: /* @__PURE__ */ (0, z.jsx)("p", {
							className: "orch-welcome-lead",
							children: "Gesamtansicht wird geladen …"
						})
					}) : !be.length && S ? /* @__PURE__ */ (0, z.jsx)("div", {
						className: "orch-welcome",
						children: /* @__PURE__ */ (0, z.jsx)("p", {
							className: "orch-welcome-lead",
							children: "Keine geladenen Läufe in der Gesamtansicht. Wähle eine Session, um direkt mit Kuro zu sprechen."
						})
					}) : be.length ? be.map((t) => /* @__PURE__ */ (0, z.jsxs)("div", {
						className: `orch-row is-${t.who}${t.xpKind ? ` is-xp-dialogue is-${t.xpKind}` : ""}`,
						children: [/* @__PURE__ */ (0, z.jsx)("div", {
							className: "orch-row-avatar",
							children: t.who === "user" ? /* @__PURE__ */ (0, z.jsx)("span", {
								className: "orch-user-av",
								"aria-hidden": "true",
								children: "Du"
							}) : /* @__PURE__ */ (0, z.jsx)(nn, {
								role: t.role || "orchestrator",
								size: 34
							})
						}), /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "orch-row-main",
							children: [/* @__PURE__ */ (0, z.jsxs)("div", {
								className: "orch-msg-head",
								children: [
									/* @__PURE__ */ (0, z.jsx)("span", {
										className: "orch-msg-author",
										children: t.who === "user" ? "Du" : t.authorName
									}),
									t.authorRole ? /* @__PURE__ */ (0, z.jsxs)("span", {
										className: "orch-msg-subrole",
										children: ["· ", t.authorRole]
									}) : null,
									t.tag ? /* @__PURE__ */ (0, z.jsx)("span", {
										className: "orch-msg-tag",
										children: t.tag
									}) : null,
									/* @__PURE__ */ (0, z.jsx)("span", {
										className: "orch-msg-time",
										children: t.time
									})
								]
							}), /* @__PURE__ */ (0, z.jsxs)("div", {
								className: `orch-bubble is-${t.who}${t.xpKind ? ` is-xp-${t.xpKind}` : ""}`,
								children: [
									/* @__PURE__ */ (0, z.jsx)("div", {
										className: "orch-msg-body",
										children: t.text
									}),
									t.xpTech ? /* @__PURE__ */ (0, z.jsx)("div", {
										className: "orch-xp-callout",
										children: /* @__PURE__ */ (0, z.jsx)("span", {
											className: "orch-xp-tech",
											children: t.xpTech
										})
									}) : null,
									Array.isArray(t.activatedSkills) && t.activatedSkills.length ? /* @__PURE__ */ (0, z.jsxs)("div", {
										className: "orch-skill-activated",
										style: { "--fx-c1": t.activatedSkills[0]?.animationSpec?.primaryColor || "#38bdf8" },
										children: ["⚡ Fähigkeit aktiviert: ", t.activatedSkills.map((e) => `${e.skillName} (Lv.${e.level || 1})`).join(" · ")]
									}) : null,
									t.learningNote ? /* @__PURE__ */ (0, z.jsxs)("div", {
										className: "orch-skill-outcome",
										children: ["✦ ", t.learningNote]
									}) : null,
									t.error ? /* @__PURE__ */ (0, z.jsx)("div", {
										className: "orch-msg-err",
										children: t.error
									}) : null,
									t.jobId && t.who !== "user" ? /* @__PURE__ */ (0, z.jsxs)("button", {
										type: "button",
										className: "orch-dossier-link",
										onClick: () => e.openJobDossier(t.jobId, "orch-chat-input").catch(() => {}),
										children: ["Akte öffnen · ", t.jobId.slice(-6)]
									}) : null
								]
							})]
						})]
					}, t.id)) : /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "orch-welcome",
						children: [/* @__PURE__ */ (0, z.jsxs)("p", {
							className: "orch-welcome-lead",
							children: [
								"Direktkanal zu ",
								/* @__PURE__ */ (0, z.jsx)("strong", { children: "Kuro" }),
								". Eine Frage wird direkt beantwortet, ein kleiner Auftrag geht als einzelner Job raus, und nur echter Strukturbedarf startet eine Mission. Kuro sagt dir, was er daraus macht."
							]
						}), /* @__PURE__ */ (0, z.jsx)("div", {
							className: "orch-starters",
							children: rn.map((e) => /* @__PURE__ */ (0, z.jsx)("button", {
								type: "button",
								className: "ghost orch-starter",
								onClick: () => f(e),
								children: e
							}, e))
						})]
					}),
					I ? /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "orch-typing",
						"aria-live": "polite",
						children: [/* @__PURE__ */ (0, z.jsx)("span", { className: "orch-typing-dot" }), /* @__PURE__ */ (0, z.jsx)("span", { children: we ? "Laufende Läufe — die Gesamtansicht ist lesend" : "Kuro arbeitet aktiv — Antworten erscheinen live" })]
					}) : null,
					be.length > 0 && (de.length > pe.length || fe.length > me.length) ? /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "orch-feed-note",
						children: [
							"Ausschnitt: ",
							pe.length,
							" von ",
							de.length,
							" Orchestrator-Läufen",
							fe.length ? ` · ${me.length} von ${fe.length} Einzeljobs` : "",
							" ",
							"· ältere sind hier nicht geladen"
						]
					}) : null
				]
			}),
			k > 0 ? /* @__PURE__ */ (0, z.jsxs)("button", {
				type: "button",
				className: "orch-new-messages",
				onClick: je,
				children: [
					"↓ ",
					k,
					" neue ",
					k === 1 ? "Nachricht" : "Nachrichten",
					/* @__PURE__ */ (0, z.jsx)("span", { children: "ans Ende springen" })
				]
			}) : null,
			/* @__PURE__ */ (0, z.jsxs)("form", {
				className: "orch-compose",
				id: "orch-chat-form",
				onSubmit: async (e) => {
					e.preventDefault(), we || await Ne(d);
				},
				children: [
					!S && (j.pending.length || j.contracts.length) ? /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "orch-approvals",
						children: [j.pending.map((e) => /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "orch-approval",
							children: [
								/* @__PURE__ */ (0, z.jsxs)("div", {
									className: "orch-approval-head",
									children: [/* @__PURE__ */ (0, z.jsx)("b", { children: "Zugriff nötig" }), /* @__PURE__ */ (0, z.jsxs)("span", { children: [
										e.workspace || "/project",
										" · ",
										e.commandKey
									] })]
								}),
								/* @__PURE__ */ (0, z.jsx)("p", { children: e.reason || "Ich brauche diesen Befehl, um den nächsten Schritt auszuführen." }),
								/* @__PURE__ */ (0, z.jsxs)("details", { children: [/* @__PURE__ */ (0, z.jsx)("summary", { children: "Befehl anzeigen" }), /* @__PURE__ */ (0, z.jsx)("code", { children: e.command })] }),
								/* @__PURE__ */ (0, z.jsxs)("div", {
									className: "orch-approval-actions",
									children: [
										/* @__PURE__ */ (0, z.jsx)("button", {
											type: "button",
											className: "primary",
											onClick: () => re(e.id, "allow", "once"),
											children: "Einmal erlauben"
										}),
										/* @__PURE__ */ (0, z.jsxs)("button", {
											type: "button",
											onClick: () => re(e.id, "allow", "always"),
											children: ["Dauerhaft für ", e.commandKey]
										}),
										/* @__PURE__ */ (0, z.jsx)("button", {
											type: "button",
											className: "danger",
											onClick: () => re(e.id, "deny"),
											children: "Ablehnen"
										})
									]
								})
							]
						}, e.id)), j.contracts.map((e) => /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "orch-approval is-contract",
							children: [
								/* @__PURE__ */ (0, z.jsxs)("div", {
									className: "orch-approval-head",
									children: [/* @__PURE__ */ (0, z.jsx)("b", { children: "Arbeitsregel anpassen?" }), /* @__PURE__ */ (0, z.jsx)("span", { children: e.impact?.workShape || "Mission" })]
								}),
								/* @__PURE__ */ (0, z.jsx)("p", { children: e.reason }),
								/* @__PURE__ */ (0, z.jsxs)("div", {
									className: "orch-approval-actions",
									children: [/* @__PURE__ */ (0, z.jsx)("button", {
										type: "button",
										className: "primary",
										onClick: () => ie(e.id, "allow"),
										children: "Anpassung erlauben"
									}), /* @__PURE__ */ (0, z.jsx)("button", {
										type: "button",
										className: "danger",
										onClick: () => ie(e.id, "deny"),
										children: "Ablehnen"
									})]
								})
							]
						}, e.id))]
					}) : null,
					h && !we ? /* @__PURE__ */ (0, z.jsx)("input", {
						type: "text",
						className: "orch-context-input",
						placeholder: "Optionaler Kontext / Datei-Hinweis …",
						value: p,
						onChange: (e) => m(e.target.value)
					}) : null,
					/* @__PURE__ */ (0, z.jsx)("textarea", {
						id: "orch-chat-input",
						rows: 2,
						maxLength: 4e3,
						placeholder: we ? "Gesamtansicht ist lesend — Session wählen …" : I ? "Direkt an Kuro senden (Scope anpassen, nachfragen) …" : o ? "Auftrag, Frage oder Mission …" : "Frage oder Auftrag ohne Session …",
						value: d,
						onChange: (e) => f(e.target.value),
						onKeyDown: (e) => {
							e.key === "Enter" && !e.shiftKey && (e.preventDefault(), Ne(d));
						},
						disabled: we || ae?.state !== void 0 && ae.state !== "active"
					}),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "orch-compose-bar",
						children: [
							we ? null : /* @__PURE__ */ (0, z.jsxs)("button", {
								type: "button",
								className: "orch-ctx-btn" + (h ? " on" : ""),
								onClick: () => g((e) => !e),
								children: ["Kontext ", h ? "▴" : "▾"]
							}),
							/* @__PURE__ */ (0, z.jsx)("span", {
								className: "orch-compose-hint",
								children: we ? "Gesamtansicht ist lesend — wähle eine Session" : I ? "Sendet direkt in die laufende Mission" : Ae ? `Erwartet: ${Ae} · Enter sendet` : "Enter sendet · Shift+Enter Umbruch"
							}),
							/* @__PURE__ */ (0, z.jsxs)("button", {
								className: "primary orch-send-btn",
								type: "submit",
								id: "orch-chat-send",
								disabled: v || !d.trim() || we,
								"aria-label": ke,
								title: ke,
								children: [/* @__PURE__ */ (0, z.jsx)("svg", {
									width: "16",
									height: "16",
									viewBox: "0 0 18 18",
									fill: "none",
									"aria-hidden": "true",
									children: /* @__PURE__ */ (0, z.jsx)("path", {
										d: "M15.8 2.2 7.6 10.4M15.8 2.2l-4.6 13.6-3.6-5.4L2.2 6.8l13.6-4.6Z",
										stroke: "currentColor",
										strokeWidth: "1.7",
										strokeLinecap: "round",
										strokeLinejoin: "round"
									})
								}), /* @__PURE__ */ (0, z.jsx)("span", { children: ke })]
							})
						]
					})
				]
			})
		]
	});
}
// factory/web/VirtualList.jsx
var sn = typeof window < "u" ? _.useLayoutEffect : _.useEffect, cn = 10;
function ln({ items: e = [], itemHeight: t = 44, threshold: n = 40, overscan: r = 4, id: i, className: a = "", ariaLive: o, role: s, empty: c = null, header: l = null, renderItem: u, getKey: d, preserveScrollOnPrepend: f = !1, resetKey: p = "", scrollToTopSeq: m = 0, onScrollLockChange: h, onPrependedWhileLocked: g }) {
	let v = (0, _.useRef)(null), y = (0, _.useRef)(0), b = (0, _.useRef)(!1), x = (0, _.useRef)(null), C = (0, _.useRef)(p), w = (0, _.useRef)(m), [T, E] = (0, _.useState)(0), [D, O] = (0, _.useState)(320), k = (e, t) => d ? d(e, t) : e?.id ?? t;
	(0, _.useEffect)(() => {
		let e = v.current;
		if (!e) return;
		let t = () => {
			let t = Number(e.clientHeight || 0);
			t > 0 && O(t);
		};
		if (t(), typeof ResizeObserver == "function") {
			let n = new ResizeObserver(t);
			return n.observe(e), () => n.disconnect();
		}
	}, []), sn(() => {
		let n = v.current;
		if (!n) return;
		if (C.current !== p || w.current !== m) {
			C.current = p, w.current = m, n.scrollTop = 0, y.current = 0, E(0), b.current && (b.current = !1, h?.(!1)), x.current = e.length ? k(e[0], 0) : null;
			return;
		}
		let r = e.length ? k(e[0], 0) : null;
		if (f && b.current && x.current !== null && r !== null && r !== x.current) {
			let r = e.findIndex((e, t) => k(e, t) === x.current);
			if (r > 0) {
				let e = r * t, i = (y.current || n.scrollTop || 0) + e;
				n.scrollTop = i, y.current = i, E(i), g?.(r);
			}
		}
		x.current = r;
	}, [
		e,
		t,
		f,
		p,
		m
	]);
	let A = S({
		itemCount: e.length,
		itemHeight: t,
		scrollTop: T,
		viewportHeight: D,
		overscan: r,
		threshold: n
	}), j = e.slice(A.startIndex, A.endIndex);
	return /* @__PURE__ */ (0, z.jsxs)("div", {
		ref: v,
		id: i,
		className: a,
		"aria-live": o,
		role: s,
		"data-virtualized": A.virtualized ? "1" : "0",
		"data-total-items": e.length,
		onScroll: (t) => {
			let r = t.currentTarget.scrollTop || 0;
			if (y.current = r, (e.length > n || T !== 0) && E(r), f) {
				let e = r > cn;
				e !== b.current && (b.current = e, h?.(e));
			}
		},
		children: [l, e.length === 0 ? c : /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [
			A.topPx > 0 ? /* @__PURE__ */ (0, z.jsx)("div", {
				className: "virt-spacer",
				style: { height: `${A.topPx}px` },
				"aria-hidden": "true"
			}) : null,
			j.map((e, t) => {
				let n = A.startIndex + t, r = d ? d(e, n) : n;
				return /* @__PURE__ */ (0, z.jsx)(_.Fragment, { children: u(e, n) }, r);
			}),
			A.bottomPx > 0 ? /* @__PURE__ */ (0, z.jsx)("div", {
				className: "virt-spacer",
				style: { height: `${A.bottomPx}px` },
				"aria-hidden": "true"
			}) : null
		] })]
	});
}
// factory/web/SessionsPanel.jsx
function un({ store: e }) {
	let { sessions: t, jobs: n, selectedSessionId: r } = C(e, e.selectors.sessions), [i, a] = (0, _.useState)(""), o = t.filter((e) => e.state === "active").length, s = t.filter((e) => e.state !== "active").length, c = (e) => n.filter((t) => t.sessionId === e).slice(0, 4);
	return /* @__PURE__ */ (0, z.jsxs)("section", {
		className: "panel chats",
		id: "p-chats",
		children: [
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "phead",
				children: [/* @__PURE__ */ (0, z.jsx)("h2", { children: "Sessions" }), /* @__PURE__ */ (0, z.jsxs)("span", {
					className: "hint",
					id: "chat-count",
					children: [
						t.length,
						" · ",
						o,
						" aktiv · ",
						s,
						" Archiv"
					]
				})]
			}),
			/* @__PURE__ */ (0, z.jsx)(ln, {
				id: "chats",
				className: "chatlist",
				items: t,
				itemHeight: 84,
				threshold: 35,
				getKey: (e) => e.id,
				empty: /* @__PURE__ */ (0, z.jsx)("div", {
					className: "chat-empty",
					children: "Noch keine Session. Unten eine anlegen oder einfach einen Auftrag senden — die Session entsteht automatisch."
				}),
				renderItem: (t) => {
					let n = c(t.id), i = Math.max(0, Number(t.jobs || 0) - n.length);
					return /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "chat" + (t.id === r ? " on" : ""),
						"data-session": t.id,
						role: "button",
						tabIndex: 0,
						onClick: () => e.selectSession(t.id),
						onKeyDown: (n) => {
							(n.key === "Enter" || n.key === " ") && (n.preventDefault(), e.selectSession(t.id));
						},
						children: [
							/* @__PURE__ */ (0, z.jsxs)("div", {
								className: "chat-top",
								children: [/* @__PURE__ */ (0, z.jsx)("span", {
									className: "chat-name",
									children: t.name
								}), /* @__PURE__ */ (0, z.jsx)("span", {
									className: "chat-meta",
									children: t.state === "active" ? "aktiv" : _e(t, { compact: !0 })
								})]
							}),
							/* @__PURE__ */ (0, z.jsxs)("div", {
								className: "chat-meta",
								children: [
									t.project || "ohne Projekt",
									" · ",
									Number(t.jobs || 0),
									" Turns · ",
									he(t.updatedAt)
								]
							}),
							n.length ? /* @__PURE__ */ (0, z.jsx)("div", {
								className: "chat-turns",
								children: n.map((t) => /* @__PURE__ */ (0, z.jsxs)("div", {
									className: "chat-turn",
									"data-turn": t.id,
									role: "button",
									tabIndex: 0,
									onClick: (n) => {
										n.stopPropagation(), e.openJobDossier(t.id).catch((t) => e.showToast("Akte nicht lesbar: " + t.message));
									},
									onKeyDown: (n) => {
										(n.key === "Enter" || n.key === " ") && (n.preventDefault(), n.stopPropagation(), e.openJobDossier(t.id).catch((t) => e.showToast("Akte nicht lesbar: " + t.message)));
									},
									children: [
										/* @__PURE__ */ (0, z.jsx)("span", {
											className: "role",
											children: t.role
										}),
										/* @__PURE__ */ (0, z.jsx)("span", {
											className: "task",
											children: String(t.task || "").replace(/\s+/g, " ").slice(0, 64) || "—"
										}),
										/* @__PURE__ */ (0, z.jsxs)("span", {
											className: "state",
											children: [Qe(t), t.exit === null || t.exit === void 0 ? "" : ` ${t.exit}`]
										})
									]
								}, t.id))
							}) : null,
							i > 0 ? /* @__PURE__ */ (0, z.jsxs)("div", {
								className: "chat-meta",
								children: [
									"+",
									i,
									" ältere Turns"
								]
							}) : null
						]
					});
				}
			}),
			/* @__PURE__ */ (0, z.jsxs)("form", {
				className: "chatnew",
				id: "chat-new",
				onSubmit: async (t) => {
					t.preventDefault();
					let n = i.trim();
					if (!n) document.getElementById("chat-name")?.focus();
					else try {
						await e.createSession({ name: n }), a("");
					} catch (t) {
						e.showToast("Fehler: " + t.message);
					}
				},
				children: [/* @__PURE__ */ (0, z.jsx)("input", {
					id: "chat-name",
					placeholder: "neue Session — Name",
					maxLength: 80,
					autoComplete: "off",
					required: !0,
					value: i,
					onChange: (e) => a(e.target.value)
				}), /* @__PURE__ */ (0, z.jsx)("button", {
					className: "primary",
					type: "submit",
					children: "anlegen"
				})]
			})
		]
	});
}
// factory/web/MissionPanel.jsx
var dn = [
	"queued",
	"running",
	"waiting"
], fn = /* @__PURE__ */ new Set([
	"complete",
	"blocked",
	"failed",
	"invalid_contract",
	"running",
	"waiting"
]);
function pn(e) {
	let t = Number(e);
	if (!Number.isFinite(t) || t <= 0) return "—";
	if (t < 1e3) return t + " ms";
	let n = Math.round(t / 1e3);
	if (n < 60) return n + " s";
	let r = Math.floor(n / 60);
	return r < 60 ? r + " m " + n % 60 + " s" : Math.floor(r / 60) + " h " + r % 60 + " m";
}
function mn(e, t = 420) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n.length > t ? n.slice(0, t - 1) + "…" : n;
}
function hn(e, t) {
	let n = (e) => e && dn.includes(e.state), r = e?.stages?.[Math.max(0, Number(e.stageIndex) || 0)], i = r?.jobId ? t.find((e) => e.id === r.jobId) : null;
	return n(i) ? i.id : t.find((t) => t.role === "orchestrator" && n(t) && (!e?.sessionId || t.sessionId === e.sessionId))?.id || "";
}
function gn({ store: e }) {
	let { missions: t, jobs: n, progression: r } = C(e, e.selectors.mission), [i, a] = (0, _.useState)(""), o = t?.current || null, s = o ? hn(o, n) : "", c = o?.stages || [], l = c.length, u = Math.min(Math.max(0, Number(o?.stageIndex) || 0), Math.max(0, l - 1)), d = (o?.reports || []).slice(-10).reverse(), f = String(o?.goal || "").replace(/\s+/g, " ").trim(), p = o ? o.scope ? `${o.scope} — ${f}` : f : "";
	return /* @__PURE__ */ (0, z.jsxs)("section", {
		className: "panel mission",
		id: "p-mission",
		"data-job": s,
		children: [
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "phead",
				children: [/* @__PURE__ */ (0, z.jsx)("h2", { children: "Mission" }), /* @__PURE__ */ (0, z.jsx)("span", {
					className: "hint",
					id: "mission-meta",
					children: o ? `${o.state || "—"} · ${o.workShape || "standard"} · Revision ${o.revision || 1} · Stufe ${u + 1}/${l}${o.replanPending ? " · Neuplanung läuft" : ""}` : t ? `${t.running || 0} laufen · ${t.blocked || 0} blockiert` : "keine Daten"
				})]
			}),
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "mission-body",
				children: [
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "mission-goal" + (o?.state === "blocked" ? " bad" : ""),
						id: "mission-goal",
						title: p.slice(0, 2e3),
						children: o ? mn(p) : "Keine Mission. Ein Orchestrator-Auftrag startet eine."
					}),
					o && c.length ? /* @__PURE__ */ (0, z.jsx)("div", {
						className: "mission-track",
						"aria-label": "Stufenfortschritt",
						children: c.map((e, t) => {
							let n = String(e.state || "pending"), r = fn.has(n) ? n : n === "complete_with_errors" ? "failed" : "pending";
							return /* @__PURE__ */ (0, z.jsx)("span", {
								className: `mission-step ${r}${t === u ? " current" : ""}`,
								title: `${e.stage || "Stufe " + (t + 1)}: ${n}`
							}, (e.stage || "s") + "-" + t);
						})
					}) : null,
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "mission-grid",
						children: [/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "mission-col",
							children: [/* @__PURE__ */ (0, z.jsx)("div", {
								className: "label",
								children: "Stufen"
							}), /* @__PURE__ */ (0, z.jsx)("div", {
								className: "mission-stages",
								id: "mission-stages",
								children: o ? c.length ? c.map((e, t) => {
									let i = String(e.state || "pending"), a = fn.has(i) ? i : i === "complete_with_errors" ? "failed" : "", s = e.jobId ? n.find((t) => t.id === e.jobId) : null, c = Array.isArray(s?.activatedSkills) && s.activatedSkills.length ? s.activatedSkills : (r?.recentActivations || []).filter((t) => e.jobId && t.jobId === e.jobId), l = (r?.recentImpulses || []).find((t) => e.jobId && t.jobId === e.jobId || t.missionId && o.id && t.missionId === o.id && t.summary);
									return /* @__PURE__ */ (0, z.jsxs)(_.Fragment, { children: [
										/* @__PURE__ */ (0, z.jsxs)("div", {
											className: "mission-stage",
											children: [
												/* @__PURE__ */ (0, z.jsx)("span", {
													className: "name",
													children: e.stage || "—"
												}),
												/* @__PURE__ */ (0, z.jsx)("span", {
													className: "dur",
													children: pn(e.durationMs)
												}),
												/* @__PURE__ */ (0, z.jsx)("span", {
													className: `badge ${a}`,
													children: i
												})
											]
										}),
										e.error ? /* @__PURE__ */ (0, z.jsx)("div", {
											className: "mission-error",
											children: e.error
										}) : null,
										e.report ? /* @__PURE__ */ (0, z.jsx)("div", {
											className: "mission-report",
											children: String(e.report).slice(0, 300)
										}) : null,
										c.length ? /* @__PURE__ */ (0, z.jsxs)("div", {
											className: "orch-skill-activated",
											style: { "--fx-c1": c[0]?.animationSpec?.primaryColor || "#38bdf8" },
											children: ["⚡ Fähigkeit aktiviert: ", c.map((e) => `${e.skillName} (Lv.${e.level || 1})`).join(" · ")]
										}) : null,
										l?.summary ? /* @__PURE__ */ (0, z.jsxs)("div", {
											className: "mission-skill-note",
											children: ["✦ ", l.summary]
										}) : null
									] }, e.stage || t);
								}) : /* @__PURE__ */ (0, z.jsx)("div", {
									className: "mission-empty",
									children: "keine Stufen erfasst"
								}) : null
							})]
						}), /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "mission-col",
							children: [/* @__PURE__ */ (0, z.jsx)("div", {
								className: "label",
								children: "Zwischenberichte"
							}), /* @__PURE__ */ (0, z.jsx)("div", {
								className: "mission-reports",
								id: "mission-reports",
								children: o ? d.length ? d.map((e, t) => /* @__PURE__ */ (0, z.jsxs)("div", {
									className: "mission-report",
									children: [
										/* @__PURE__ */ (0, z.jsxs)("span", {
											className: "who",
											children: [
												String(e.createdAt || "").slice(11, 19),
												" · ",
												e.stage || "—"
											]
										}),
										" ",
										e.body || ""
									]
								}, e.id || t)) : /* @__PURE__ */ (0, z.jsx)("div", {
									className: "mission-empty",
									children: "noch kein Zwischenbericht"
								}) : null
							})]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, z.jsxs)("form", {
				className: "mission-control",
				id: "mission-control",
				onSubmit: async (t) => {
					t.preventDefault();
					let n = i.trim();
					if (!s) e.showToast("Kein aktiver Orchestrator");
					else if (!n) document.getElementById("mission-message")?.focus();
					else try {
						await e.sendMissionMessage(s, n), a("");
					} catch (t) {
						e.showToast("Fehler: " + t.message);
					}
				},
				children: [
					/* @__PURE__ */ (0, z.jsx)("input", {
						id: "mission-message",
						placeholder: "Nachricht an den Orchestrator — Scope ändern, nachfragen",
						autoComplete: "off",
						maxLength: 4e3,
						disabled: !s,
						value: i,
						onChange: (e) => a(e.target.value)
					}),
					/* @__PURE__ */ (0, z.jsx)("button", {
						className: "primary",
						type: "submit",
						id: "mission-send",
						disabled: !s,
						children: "senden"
					}),
					o?.state === "blocked" ? /* @__PURE__ */ (0, z.jsx)("button", {
						className: "primary",
						type: "button",
						id: "mission-resume",
						onClick: async () => {
							if (o?.id) try {
								await e.resumeMission(o.id);
							} catch (t) {
								e.showToast("Fehler: " + t.message);
							}
						},
						children: "fortsetzen"
					}) : null,
					/* @__PURE__ */ (0, z.jsx)("button", {
						className: "ghost",
						type: "button",
						id: "mission-cancel",
						disabled: !s,
						onClick: async () => {
							if (!s) e.showToast("Kein aktiver Orchestrator");
							else if (globalThis.confirm?.("Laufenden Orchestrator abbrechen? Die Kind-Jobs bleiben sichtbar.")) try {
								await e.cancelMissionJob(s);
							} catch (t) {
								e.showToast("Fehler: " + t.message);
							}
						},
						children: "abbrechen"
					})
				]
			})
		]
	});
}
// factory/web/LedgerPanel.jsx
function _n({ store: e }) {
	let { jobs: t, progression: n } = C(e, e.selectors.ledger), r = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of n?.recentImpulses || []) t?.jobId && !e.has(t.jobId) && e.set(t.jobId, t);
		return e;
	}, [n]);
	return /* @__PURE__ */ (0, z.jsxs)("section", {
		className: "panel ledger",
		id: "p-ledger",
		children: [
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "phead",
				children: [
					/* @__PURE__ */ (0, z.jsx)("h2", { children: "Vorgänge" }),
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "pact",
						children: /* @__PURE__ */ (0, z.jsx)("button", {
							className: "ghost",
							id: "jobtable-open",
							type: "button",
							onClick: () => e.openJobTableDossier("jobtable-open"),
							children: "tabelle"
						})
					}),
					/* @__PURE__ */ (0, z.jsx)("span", {
						className: "hint",
						children: "Klick öffnet die Akte"
					})
				]
			}),
			/* @__PURE__ */ (0, z.jsx)(ln, {
				id: "jobs",
				className: "rows",
				items: t,
				itemHeight: 46,
				threshold: 40,
				getKey: (e) => e.id,
				empty: /* @__PURE__ */ (0, z.jsx)("div", {
					className: "row",
					children: /* @__PURE__ */ (0, z.jsx)("span", {
						className: "id",
						children: "noch keine Vorgänge"
					})
				}),
				renderItem: (t) => {
					let n = Xe(t), i = vt(t), a = r.get(t.id) || (t.sourceJobId ? r.get(t.sourceJobId) : null);
					return /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "row",
						role: "button",
						tabIndex: 0,
						"data-job": t.id,
						onClick: () => e.openJobDossier(t.id).catch((t) => e.showToast("Akte nicht lesbar: " + t.message)),
						onKeyDown: (n) => {
							(n.key === "Enter" || n.key === " ") && (n.preventDefault(), e.openJobDossier(t.id).catch((t) => e.showToast("Akte nicht lesbar: " + t.message)));
						},
						children: [
							/* @__PURE__ */ (0, z.jsxs)("span", {
								className: "who",
								children: [
									/* @__PURE__ */ (0, z.jsx)(nn, {
										role: t.role,
										size: 20
									}),
									/* @__PURE__ */ (0, z.jsx)("span", {
										className: "role",
										children: t.role
									}),
									/* @__PURE__ */ (0, z.jsx)("span", {
										className: "ledger-step-tag",
										title: `Arbeitsschritt: ${i.label}`,
										children: i.label
									}),
									String(t.jobKind || "work") === "skill_outjob" ? /* @__PURE__ */ (0, z.jsx)("span", {
										className: "ledger-outjob-tag",
										children: "⚒ Outjob"
									}) : null,
									Array.isArray(t.activatedSkills) && t.activatedSkills.length ? /* @__PURE__ */ (0, z.jsxs)("span", {
										className: "ledger-act-tag",
										children: [
											"⚡ ",
											t.activatedSkills.length,
											" Fähigkeit aktiviert"
										]
									}) : null
								]
							}),
							/* @__PURE__ */ (0, z.jsxs)("span", {
								className: "id",
								title: a?.summary || t.task || t.id,
								children: [t.id, a?.summary ? /* @__PURE__ */ (0, z.jsxs)("span", {
									className: "ledger-learn-line",
									children: ["✦ ", a.summary]
								}) : null]
							}),
							/* @__PURE__ */ (0, z.jsx)("span", {
								className: "time",
								children: R(t)
							}),
							/* @__PURE__ */ (0, z.jsxs)("span", {
								className: `badge ${n}`,
								children: [n, t.exit === null || t.exit === void 0 ? "" : ` ${t.exit}`]
							})
						]
					});
				}
			}),
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "hints",
				children: [
					/* @__PURE__ */ (0, z.jsx)("b", { children: "1" }),
					" Netz · ",
					/* @__PURE__ */ (0, z.jsx)("b", { children: "c" }),
					" Chat · ",
					/* @__PURE__ */ (0, z.jsx)("b", { children: "2" }),
					" Vorgänge · ",
					/* @__PURE__ */ (0, z.jsx)("b", { children: "3" }),
					" Forum · ",
					/* @__PURE__ */ (0, z.jsx)("b", { children: "4" }),
					" Strom · ",
					/* @__PURE__ */ (0, z.jsx)("b", { children: "5" }),
					" Schlüssel · ",
					/* @__PURE__ */ (0, z.jsx)("b", { children: "/" }),
					" Auftrag · ",
					/* @__PURE__ */ (0, z.jsx)("b", { children: "p" }),
					" Pause · ",
					/* @__PURE__ */ (0, z.jsx)("b", { children: "r" }),
					" Neu"
				]
			})
		]
	});
}
// factory/web/BoardPanel.jsx
function vn(e) {
	let t = String(e || "").trim();
	if (!t || t === "main") return "Leitstand";
	let n = pe(t);
	return n && n !== t ? `${n} (${t})` : t;
}
function yn({ store: e }) {
	let { threads: t, statuses: n } = C(e, e.selectors.board), [r, i] = (0, _.useState)("all"), [a, o] = (0, _.useState)(""), [s, c] = (0, _.useState)(!1), l = (0, _.useMemo)(() => t.slice().reverse(), [t]), u = (0, _.useMemo)(() => {
		let e = 0, t = 0, n = 0;
		for (let r of l) r.status === "closed" ? n += 1 : e += 1, r.pings?.length && (t += 1);
		return {
			all: l.length,
			open: e,
			pings: t,
			closed: n
		};
	}, [l]), d = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of l) {
			let n = [
				t.title,
				t.author,
				pe(t.author),
				...(t.pings || []).map((e) => e.role)
			];
			for (let e of t.comments || []) n.push(e.author, pe(e.author), e.body);
			e.set(t.id, n.filter(Boolean).join(" ").toLowerCase());
		}
		return e;
	}, [l]), f = (0, _.useMemo)(() => Oe(a), [a]), p = (0, _.useMemo)(() => l.filter((e) => r === "open" && e.status === "closed" || r === "closed" && e.status !== "closed" || r === "pings" && (!e.pings || !e.pings.length) ? !1 : ke(d.get(e.id) || "", f)), [
		l,
		r,
		d,
		f
	]), m = /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "board-status-wrap",
		children: [/* @__PURE__ */ (0, z.jsxs)("button", {
			type: "button",
			className: `board-status-toggle ${s ? "is-open" : ""}`,
			onClick: () => c((e) => !e),
			"aria-expanded": s ? "true" : "false",
			children: [
				/* @__PURE__ */ (0, z.jsxs)("span", {
					className: "board-status-label",
					children: [/* @__PURE__ */ (0, z.jsx)("b", { children: "Team-Status" }), /* @__PURE__ */ (0, z.jsx)("span", { children: n.length ? `${n.length} Rollen aktiv` : "noch kein Statusbericht" })]
				}),
				/* @__PURE__ */ (0, z.jsx)("span", {
					className: "board-status-dots",
					"aria-hidden": "true",
					children: n.slice(0, 6).map((e, t) => /* @__PURE__ */ (0, z.jsx)("span", {
						className: `board-role-pill state-${String(e.state || "idle").toLowerCase()}`,
						children: pe(e.role) || e.role
					}, e.role || t))
				}),
				/* @__PURE__ */ (0, z.jsx)("span", {
					className: "board-status-chevron",
					children: s ? "▲" : "▼"
				})
			]
		}), s ? /* @__PURE__ */ (0, z.jsx)("div", {
			className: "board-status-list",
			children: n.length ? n.slice(0, 8).map((e, t) => /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "statusline",
				children: [
					/* @__PURE__ */ (0, z.jsx)(nn, {
						role: e.role,
						size: 18
					}),
					/* @__PURE__ */ (0, z.jsx)("b", { children: vn(e.role) }),
					/* @__PURE__ */ (0, z.jsx)("span", {
						className: "status-state",
						children: e.state
					}),
					/* @__PURE__ */ (0, z.jsx)("span", {
						className: "status-summary",
						children: e.summary
					}),
					e.openTasks?.length ? /* @__PURE__ */ (0, z.jsxs)("span", {
						className: "status-open",
						children: ["offen: ", e.openTasks.join(" · ")]
					}) : null
				]
			}, e.role || t)) : /* @__PURE__ */ (0, z.jsx)("div", {
				className: "statusline",
				children: "Board-Status leer. Beim nächsten Lauf schreibt der Agent ihn."
			})
		}) : null]
	});
	return /* @__PURE__ */ (0, z.jsxs)("section", {
		className: "panel board",
		id: "p-board",
		children: [
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "phead",
				children: [/* @__PURE__ */ (0, z.jsx)("h2", { children: "Forum" }), /* @__PURE__ */ (0, z.jsxs)("span", {
					className: "hint",
					id: "board-count",
					children: [
						l.length,
						" Threads · ",
						u.open,
						" offen",
						f.length ? ` · ${p.length} Treffer` : ""
					]
				})]
			}),
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "board-toolbar",
				children: [/* @__PURE__ */ (0, z.jsx)("div", {
					className: "board-filters",
					role: "tablist",
					"aria-label": "Forum filtern",
					children: [
						{
							id: "all",
							label: "Alle",
							count: u.all
						},
						{
							id: "open",
							label: "Offen",
							count: u.open
						},
						{
							id: "pings",
							label: "Pings",
							count: u.pings
						},
						{
							id: "closed",
							label: "Ergebnis",
							count: u.closed
						}
					].map((e) => /* @__PURE__ */ (0, z.jsxs)("button", {
						type: "button",
						role: "tab",
						"aria-selected": r === e.id ? "true" : "false",
						className: `chip ${r === e.id ? "on" : ""}`,
						onClick: () => i(e.id),
						children: [
							e.label,
							" ",
							/* @__PURE__ */ (0, z.jsx)("span", {
								className: "board-chip-n",
								children: e.count
							})
						]
					}, e.id))
				}), /* @__PURE__ */ (0, z.jsxs)("div", {
					className: "board-search-wrap",
					children: [/* @__PURE__ */ (0, z.jsx)("input", {
						type: "search",
						className: "board-search",
						value: a,
						onChange: (e) => o(e.target.value),
						placeholder: "Titel, Rollen und alle Antworten durchsuchen…",
						title: "Durchsucht Titel, Autoren, Rollen und jeden Kommentar — nicht nur die letzten drei.",
						"aria-label": "Forum durchsuchen"
					}), a ? /* @__PURE__ */ (0, z.jsx)("button", {
						type: "button",
						className: "board-search-clear",
						onClick: () => o(""),
						"aria-label": "Filter leeren",
						children: "×"
					}) : null]
				})]
			}),
			/* @__PURE__ */ (0, z.jsx)(ln, {
				id: "threads",
				items: p,
				itemHeight: 156,
				threshold: 30,
				header: m,
				getKey: (e) => e.id,
				empty: /* @__PURE__ */ (0, z.jsx)("div", {
					className: "thread is-empty",
					children: /* @__PURE__ */ (0, z.jsx)("div", {
						className: "meta",
						children: l.length ? "Keine Threads passend zum aktuellen Filter." : "Forum leer. Offene Punkte und Rückfragen gehören hierher."
					})
				}),
				renderItem: (t) => {
					let n = t.status === "closed" ? "ergebnis" : t.comments?.length ? "antwort" : "frage", r = t.comments || [], i = r.length, a = i ? r[i - 1] : null, o = Math.max(0, i - 1);
					return /* @__PURE__ */ (0, z.jsxs)("div", {
						className: `thread is-${n}`,
						role: "button",
						tabIndex: 0,
						"data-thread": t.id,
						onClick: () => e.openThreadDossier(t.id).catch((t) => e.showToast("Thread nicht lesbar: " + t.message)),
						onKeyDown: (n) => {
							(n.key === "Enter" || n.key === " ") && (n.preventDefault(), e.openThreadDossier(t.id).catch((t) => e.showToast("Thread nicht lesbar: " + t.message)));
						},
						children: [
							/* @__PURE__ */ (0, z.jsxs)("div", {
								className: "who",
								children: [
									/* @__PURE__ */ (0, z.jsx)(nn, {
										role: t.author,
										size: 22
									}),
									/* @__PURE__ */ (0, z.jsx)("span", {
										className: "thread-author",
										children: vn(t.author)
									}),
									/* @__PURE__ */ (0, z.jsx)("span", {
										className: "meta",
										children: String(t.createdAt || "").slice(11, 16) || "—"
									}),
									/* @__PURE__ */ (0, z.jsx)("span", {
										className: `thread-tag ${n}`,
										children: n
									})
								]
							}),
							/* @__PURE__ */ (0, z.jsx)("h3", { children: t.title }),
							a ? /* @__PURE__ */ (0, z.jsxs)("div", {
								className: "comment thread-latest-comment",
								children: [/* @__PURE__ */ (0, z.jsx)(nn, {
									role: a.author,
									size: 18
								}), /* @__PURE__ */ (0, z.jsxs)("div", {
									className: "txt",
									children: [
										/* @__PURE__ */ (0, z.jsx)("b", { children: vn(a.author) }),
										/* @__PURE__ */ (0, z.jsx)("span", { children: a.body }),
										o > 0 ? /* @__PURE__ */ (0, z.jsxs)("span", {
											className: "thread-more-replies",
											children: [
												"+",
												o,
												" ",
												o === 1 ? "frühere Antwort" : "frühere Antworten"
											]
										}) : null
									]
								})]
							}) : null,
							t.pings?.length ? /* @__PURE__ */ (0, z.jsx)("div", {
								className: "receipt-strip",
								"aria-label": "Zustellung",
								children: t.pings.map((e) => {
									let n = (t.receipts || {})[e.role] || {}, r = n.answeredAt ? "done" : n.seenAt ? "seen" : n.fetchedAt ? "fetched" : "open", i = {
										open: "zugestellt",
										fetched: "abgerufen",
										seen: "gelesen",
										done: "geantwortet"
									}[r];
									return /* @__PURE__ */ (0, z.jsxs)("span", {
										className: `ping ${r}`,
										children: [
											/* @__PURE__ */ (0, z.jsx)("i", { "aria-hidden": "true" }),
											/* @__PURE__ */ (0, z.jsx)("span", { children: e.role }),
											/* @__PURE__ */ (0, z.jsx)("span", {
												className: "ping-state",
												children: i
											})
										]
									}, e.role);
								})
							}) : null,
							/* @__PURE__ */ (0, z.jsxs)("div", {
								className: "thread-foot",
								children: [
									/* @__PURE__ */ (0, z.jsxs)("span", { children: [
										i,
										" ",
										i === 1 ? "Antwort" : "Antworten"
									] }),
									t.pings?.length ? /* @__PURE__ */ (0, z.jsxs)("span", { children: ["· ", t.pings.map((e) => "@" + e.role).join(" ")] }) : null,
									/* @__PURE__ */ (0, z.jsxs)("span", {
										className: "open" + (t.status === "closed" ? " closed" : ""),
										children: [t.status === "closed" ? "Ergebnis" : "Offen", " →"]
									})
								]
							})
						]
					});
				}
			})
		]
	});
}
// factory/web/TracePanel.jsx
var bn = [
	{
		id: "all",
		label: "alle"
	},
	{
		id: "job",
		label: "jobs"
	},
	{
		id: "mission",
		label: "mission"
	},
	{
		id: "skill",
		label: "skills"
	},
	{
		id: "tool",
		label: "tools"
	},
	{
		id: "routing",
		label: "routing"
	},
	{
		id: "board",
		label: "forum"
	}
];
function xn(e) {
	return rt(e);
}
function Sn({ store: e, stageBridge: t }) {
	let { events: n, filter: r, paused: i, connection: a, lastEventId: o, traceError: s } = C(e, e.selectors.trace), [c, l] = (0, _.useState)(!1), [u, d] = (0, _.useState)(0), [f, p] = (0, _.useState)(0), m = a?.state || "reconnecting", h = m !== "live", g = m === "offline" ? `Datenlücke: Verbindung getrennt (${a?.error || "Daemon nicht erreichbar"})` : m === "reconnecting" ? `Live-Strom wird verbunden — Replay läuft ab ID ${a?.lastEventId || o}` : `Datenstand veraltet — Fallback aktiv (${a?.error || "keine neuen Live-Ereignisse"})`, v = () => {
		let n = !i;
		e.setPaused(n), n ? t?.pauseScheduler?.() : t?.resumeScheduler?.();
	}, y = (0, _.useCallback)((e) => {
		l(e), e || d(0);
	}, []), b = (0, _.useCallback)((e) => {
		d((t) => t + e);
	}, []), x = () => {
		l(!1), d(0), p((e) => e + 1);
	}, S = (t) => {
		l(!1), d(0), p((e) => e + 1), e.loadTrace(t);
	};
	return /* @__PURE__ */ (0, z.jsxs)("section", {
		className: "panel trace",
		id: "p-trace",
		"data-scroll-locked": c ? "1" : "0",
		children: [
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "phead",
				children: [
					/* @__PURE__ */ (0, z.jsx)("h2", { children: "Strom" }),
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "chips",
						id: "filters",
						children: bn.map((e) => /* @__PURE__ */ (0, z.jsx)("button", {
							className: "chip" + (r === e.id ? " on" : ""),
							"data-f": e.id,
							type: "button",
							onClick: () => S(e.id),
							children: e.label
						}, e.id))
					}),
					/* @__PURE__ */ (0, z.jsx)("button", {
						className: "ghost" + (i ? " on" : ""),
						id: "pause",
						type: "button",
						onClick: v,
						children: i ? "läuft weiter" : "pausieren"
					})
				]
			}),
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "ev head",
				"aria-hidden": "true",
				children: [
					/* @__PURE__ */ (0, z.jsx)("span", {
						className: "t",
						children: "Zeit"
					}),
					/* @__PURE__ */ (0, z.jsx)("span", {
						className: "type",
						children: "Typ"
					}),
					/* @__PURE__ */ (0, z.jsx)("span", {
						className: "msg",
						children: "Detail"
					})
				]
			}),
			/* @__PURE__ */ (0, z.jsx)("div", {
				className: "trace-gap" + (m === "offline" ? " bad" : ""),
				id: "trace-gap",
				hidden: !h,
				children: h ? g : ""
			}),
			c ? /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "trace-lock-bar",
				id: "trace-scroll-lock",
				role: "status",
				"aria-live": "polite",
				children: [/* @__PURE__ */ (0, z.jsxs)("span", {
					className: "trace-lock-label",
					children: [
						/* @__PURE__ */ (0, z.jsx)("i", {
							className: "trace-lock-dot",
							"aria-hidden": "true"
						}),
						"Scroll-Sperre aktiv",
						u > 0 ? ` · ${u} neu` : " · Leseposition fixiert"
					]
				}), /* @__PURE__ */ (0, z.jsx)("button", {
					type: "button",
					className: "ghost trace-lock-btn",
					id: "trace-jump-live",
					onClick: x,
					children: "Zum Neuesten ↑"
				})]
			}) : null,
			/* @__PURE__ */ (0, z.jsx)(ln, {
				id: "events",
				className: "stream",
				ariaLive: "polite",
				items: n,
				itemHeight: 25,
				threshold: 40,
				preserveScrollOnPrepend: !0,
				resetKey: r,
				scrollToTopSeq: f,
				onScrollLockChange: y,
				onPrependedWhileLocked: b,
				getKey: (e, t) => e.id == null ? `ev-${e.t || ""}-${e.type || ""}-${t}` : `ev-${e.id}`,
				empty: s ? /* @__PURE__ */ (0, z.jsx)("div", {
					className: "row",
					children: /* @__PURE__ */ (0, z.jsx)("span", {
						className: "meta",
						children: s
					})
				}) : null,
				renderItem: (e) => /* @__PURE__ */ (0, z.jsxs)("div", {
					className: "ev" + (e._fresh ? " fresh" : ""),
					"data-kind": Ze(e.type),
					"data-event-id": e.id == null ? void 0 : String(e.id),
					children: [
						/* @__PURE__ */ (0, z.jsx)("span", {
							className: "t",
							children: String(e.t || "").slice(11, 19)
						}),
						/* @__PURE__ */ (0, z.jsx)("span", {
							className: "type",
							children: e.type
						}),
						/* @__PURE__ */ (0, z.jsx)("span", {
							className: "msg",
							children: xn(e)
						})
					]
				})
			})
		]
	});
}
// factory/web/RoutesPanel.jsx
var Cn = [
	{
		key: "routeRegret",
		label: "Regret",
		hint: "1 − gewählter Score / bester Score"
	},
	{
		key: "contractRejectRate",
		label: "Contract-Rejects",
		hint: "Anteil Versuche ohne gültigen Contract (rejected / attempts)"
	},
	{
		key: "contextLossRate",
		label: "Kontextverlust",
		hint: "verworfene / alle Notizen im Digest"
	}
];
function wn(e, t) {
	return !t || e == null ? "n/a" : (Number(e) * 100).toFixed(1) + " %";
}
function Tn({ store: e }) {
	let { routing: t } = C(e, e.selectors.routes), n = t?.keys || [], r = t?.metrics || null;
	return /* @__PURE__ */ (0, z.jsxs)("section", {
		className: "panel routes",
		id: "p-routes",
		children: [
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "phead",
				children: [/* @__PURE__ */ (0, z.jsx)("h2", { children: "Routing & Grenzen" }), /* @__PURE__ */ (0, z.jsxs)("span", {
					className: "hint",
					children: [t?.strategy || "verteilt", " · RPM / Grenze"]
				})]
			}),
			/* @__PURE__ */ (0, z.jsx)(Lt, {
				store: e,
				compact: !0,
				onOpenFull: () => e.setStageView?.("router")
			}),
			/* @__PURE__ */ (0, z.jsx)("div", {
				id: "metrics",
				children: r ? Cn.map(({ key: e, label: t, hint: n }) => {
					let i = r[e] || {}, a = Number(i.samples || 0), o = i.level || "unknown";
					return /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "row metric",
						title: n,
						children: [/* @__PURE__ */ (0, z.jsxs)("span", { children: [t, /* @__PURE__ */ (0, z.jsx)("span", {
							className: `lvl ${o}`,
							children: o
						})] }), /* @__PURE__ */ (0, z.jsxs)("span", {
							className: "id",
							children: [
								wn(i.value, a),
								" · ",
								a ? `n ${a}` : "keine Spur"
							]
						})]
					}, e);
				}) : /* @__PURE__ */ (0, z.jsx)("div", {
					className: "row",
					children: /* @__PURE__ */ (0, z.jsx)("span", {
						className: "id",
						children: "Keine Routing-Werte geliefert"
					})
				})
			}),
			/* @__PURE__ */ (0, z.jsx)("div", {
				id: "keys",
				children: n.length ? n.map((e) => {
					let t = Math.max(0, Math.min(1, e.rpm / Math.max(1, e.learnedLimit))), n = `${e.rpm}/${e.learnedLimit} RPM · ${e.latency} ms · ok ${e.ok} · err ${e.err}${e.cooldownMs ? ` · Ruhezeit ${e.cooldownMs} ms` : ""}`;
					return /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "row",
						title: n,
						children: [/* @__PURE__ */ (0, z.jsxs)("span", { children: [e.key, /* @__PURE__ */ (0, z.jsx)("span", {
							className: "meter",
							children: /* @__PURE__ */ (0, z.jsx)("i", {
								className: e.cooldownMs ? "cool" : t > .7 ? "warm" : "",
								style: { width: `${Math.round(t * 100)}%` }
							})
						})] }), /* @__PURE__ */ (0, z.jsxs)("span", {
							className: "id",
							children: [
								e.rpm,
								"/",
								e.learnedLimit,
								" · ",
								e.latency,
								" ms"
							]
						})]
					}, e.key);
				}) : /* @__PURE__ */ (0, z.jsx)("div", {
					className: "row",
					children: /* @__PURE__ */ (0, z.jsx)("span", {
						className: "id",
						children: "Keine Schlüssel im Pool — Agenten können nicht starten."
					})
				})
			})
		]
	});
}
// factory/web/DockComposer.jsx
function En({ store: e, onDockMeasure: t }) {
	let { entryMode: n, roles: r, sessions: i, workspaces: a, selectedSessionId: o, selectedWorkspace: s, projectLabel: c, jobs: l, intakePreview: u } = C(e, e.selectors.composer), { activeRailTab: d, activeMonitorTab: f, stageView: p } = C(e, e.selectors.layout), m = (0, _.useRef)(null), h = (0, _.useRef)(!1), [g, v] = (0, _.useState)(!1), [y, b] = (0, _.useState)(!1), [S, w] = (0, _.useState)(""), [T, E] = (0, _.useState)(""), [D, O] = (0, _.useState)("orchestrator"), [k, A] = (0, _.useState)(""), [j, ee] = (0, _.useState)(""), M = n === "orchestrator", N = M && r.includes("orchestrator") ? ["orchestrator"] : r;
	(0, _.useEffect)(() => {
		N.includes(D) || (N.includes("orchestrator") ? O("orchestrator") : N.length && O(N[0]));
	}, [N, D]);
	let P = Ce(S, T);
	(0, _.useEffect)(() => {
		M && e.previewIntake?.(P);
	}, [
		M,
		P,
		e
	]), (0, _.useEffect)(() => {
		if (t?.(m.current), typeof ResizeObserver == "function" && m.current) {
			let e = new ResizeObserver(() => t?.(m.current));
			return e.observe(m.current), () => e.disconnect();
		}
	}, [t, g]);
	let F = i.find((e) => e.id === o), te = M ? x(l, o) : null, ne = u?.text === P ? u.lane : void 0, re = M ? xe({
		lane: ne,
		live: !!te
	}) : "Einreihen", ie = M ? Se(ne) : "", ae = a.filter((e) => e.available), oe = [...new Set(i.map((e) => String(e.project || "").trim()).filter(Boolean))];
	return /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "dock",
		ref: m,
		children: [/* @__PURE__ */ (0, z.jsxs)("nav", {
			className: "tabs",
			"aria-label": "Bereiche",
			children: [
				/* @__PURE__ */ (0, z.jsx)("a", {
					href: "#p-net",
					onClick: () => e.setStageView?.("swarm"),
					children: "Schwarm"
				}),
				/* @__PURE__ */ (0, z.jsx)("a", {
					href: "#p-orch-chat",
					onClick: () => e.setRailTab("chat"),
					children: "Büro"
				}),
				/* @__PURE__ */ (0, z.jsx)("a", {
					href: "#p-ledger",
					onClick: () => e.setMonitorTab("ledger"),
					children: "Vorgänge"
				}),
				/* @__PURE__ */ (0, z.jsx)("a", {
					href: "#p-board",
					onClick: () => e.setRailTab("mission"),
					children: "Forum"
				}),
				/* @__PURE__ */ (0, z.jsx)("a", {
					href: "#p-trace",
					onClick: () => e.setMonitorTab("trace"),
					children: "Strom"
				}),
				/* @__PURE__ */ (0, z.jsx)("a", {
					href: "#p-routes",
					onClick: () => e.setMonitorTab("routes"),
					children: "Schlüssel"
				})
			]
		}), /* @__PURE__ */ (0, z.jsxs)("div", {
			className: "dock-bar",
			children: [/* @__PURE__ */ (0, z.jsxs)("nav", {
				className: "dock-nav",
				"aria-label": "Werkzeuge",
				children: [
					/* @__PURE__ */ (0, z.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (p === "swarm" ? " on" : ""),
						onClick: () => {
							e.setStageView?.("swarm"), e.setState({ focusAgent: null }), document.getElementById("p-net")?.scrollIntoView({ block: "nearest" });
						},
						children: "Bühne"
					}),
					/* @__PURE__ */ (0, z.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "chat" ? " on" : ""),
						onClick: () => e.setRailTab("chat"),
						children: "Büro"
					}),
					/* @__PURE__ */ (0, z.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "mission" ? " on" : ""),
						onClick: () => e.setRailTab("mission"),
						children: "Forum"
					}),
					/* @__PURE__ */ (0, z.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "monitor" && f === "ledger" ? " on" : ""),
						onClick: () => e.setMonitorTab("ledger"),
						children: "Vorgänge"
					}),
					/* @__PURE__ */ (0, z.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "monitor" && f === "trace" ? " on" : ""),
						onClick: () => e.setMonitorTab("trace"),
						children: "Strom"
					}),
					/* @__PURE__ */ (0, z.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "monitor" && f === "routes" ? " on" : ""),
						onClick: () => e.setMonitorTab("routes"),
						children: "Schlüssel"
					}),
					/* @__PURE__ */ (0, z.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "monitor" && f === "sessions" ? " on" : ""),
						onClick: () => e.setMonitorTab("sessions"),
						children: "Sessions"
					})
				]
			}), /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "composer" + (g ? " expanded" : ""),
				children: [/* @__PURE__ */ (0, z.jsxs)("form", {
					id: "jobform",
					className: g ? "expanded" : "",
					onSubmit: async (t) => {
						if (t.preventDefault(), !h.current) {
							if (!S.trim()) e.showToast("Auftrag fehlt"), document.getElementById("task")?.focus();
							else {
								h.current = !0, b(!0);
								try {
									if (D === "orchestrator") {
										let t = await e.sendOrchestratorChat(P);
										if (t?.lane === "chat" && e.setRailTab?.("chat"), !t) return;
									} else if (!await e.submitJob({
										role: D,
										task: S,
										context: T
									})) return;
									w(""), E("");
								} catch (t) {
									e.showToast("Fehler: " + t.message);
								} finally {
									h.current = !1, b(!1);
								}
							}
						}
					},
					children: [
						/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "crow",
							children: [
								/* @__PURE__ */ (0, z.jsx)("input", {
									id: "task",
									placeholder: M ? te ? "Nachricht an den laufenden Orchestrator …" : "Auftrag, Frage oder Mission …" : "Schnellauftrag — / fokussiert",
									autoComplete: "off",
									required: !0,
									value: S,
									onChange: (e) => w(e.target.value)
								}),
								/* @__PURE__ */ (0, z.jsx)("button", {
									className: "primary",
									type: "submit",
									disabled: y,
									"aria-busy": y ? "true" : "false",
									title: M ? te ? "Sendet eine Nachricht an den laufenden Orchestrator." : "Kuro entscheidet: Direktantwort, einzelner Job oder Mission." : "Reiht einen einzelnen Job ein.",
									children: re
								}),
								/* @__PURE__ */ (0, z.jsx)("button", {
									className: "ghost more",
									type: "button",
									id: "composer-more",
									"aria-expanded": g ? "true" : "false",
									"aria-controls": "jobform",
									onClick: () => v((e) => !e),
									children: g ? "Weniger" : "Optionen"
								})
							]
						}),
						M ? /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "crow-secondary",
							children: [/* @__PURE__ */ (0, z.jsx)("span", {
								className: "dock-mode",
								children: te ? "Laufende Mission · Sendet an den Orchestrator" : ie ? `Nächster Schritt: ${ie}` : "Neuer Auftrag · Kuro entscheidet über die Lane"
							}), /* @__PURE__ */ (0, z.jsx)("button", {
								className: "ghost dock-second-mission",
								type: "button",
								id: "hierarchy",
								disabled: y,
								title: "Startet bewusst eine zweite Mission — auch während eine läuft.",
								onClick: async () => {
									if (h.current) return;
									let t = Ce(S, T);
									if (!t) e.showToast("Ziel in das Auftragsfeld schreiben"), document.getElementById("task")?.focus();
									else if (!te || globalThis.confirm?.("In dieser Session läuft bereits ein Orchestrator. Trotzdem eine zweite Mission starten?")) {
										h.current = !0, b(!0);
										try {
											await e.startMission({ goal: t }) && (w(""), E(""));
										} catch (t) {
											e.showToast("Fehler: " + t.message);
										} finally {
											h.current = !1, b(!1);
										}
									}
								},
								children: "Neue Mission"
							})]
						}) : null,
						/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "cadv",
							children: [
								/* @__PURE__ */ (0, z.jsx)("select", {
									id: "role",
									"aria-label": "Rolle",
									value: D,
									onChange: (e) => O(e.target.value),
									children: N.map((e) => /* @__PURE__ */ (0, z.jsx)("option", {
										value: e,
										children: e
									}, e))
								}),
								/* @__PURE__ */ (0, z.jsxs)("select", {
									id: "session",
									"aria-label": "Session",
									value: o,
									onChange: (t) => e.selectSession(t.target.value),
									children: [/* @__PURE__ */ (0, z.jsx)("option", {
										value: "",
										children: "ohne Session"
									}), i.map((e) => /* @__PURE__ */ (0, z.jsx)("option", {
										value: e.id,
										children: `${e.name}${e.project ? " · " + e.project : ""}${e.workspace ? " · " + e.workspace : ""} (${e.bytes}/${e.budgetBytes} B)${e.state === "active" ? "" : ` · Archiv (${e.daysLeft ?? 0} T)`}`
									}, e.id))]
								}),
								/* @__PURE__ */ (0, z.jsx)("select", {
									id: "workspace",
									"aria-label": "Workspace",
									disabled: !!F,
									value: F ? F.workspace || "" : s,
									onChange: (t) => e.setState({ selectedWorkspace: t.target.value }),
									title: F ? F.workspace ? `Session ist an Workspace ${F.workspace} gebunden.` : "Session hat keinen zusaetzlichen Workspace; Bindung bleibt /project." : ae.length ? "Workspace fuer neue Sessions; read-only oder explizit schreibbar je Eintrag. Bestehende Sessions behalten ihre Bindung." : "Kein zusaetzlicher Workspace konfiguriert; neue Sessions laufen gegen /project.",
									children: a.length ? /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [/* @__PURE__ */ (0, z.jsx)("option", {
										value: "",
										children: "— Standard /project —"
									}), a.map((e) => /* @__PURE__ */ (0, z.jsx)("option", {
										value: e.id,
										disabled: !e.available,
										children: `${e.label}${e.readOnly ? " · read-only" : " · schreibbar"}${e.available ? "" : " · nicht verfügbar"}`
									}, e.id))] }) : /* @__PURE__ */ (0, z.jsx)("option", {
										value: "",
										disabled: !0,
										children: "kein zusätzlicher Workspace konfiguriert"
									})
								}),
								/* @__PURE__ */ (0, z.jsx)("input", {
									id: "project",
									list: "project-list",
									placeholder: "Projekt / Label",
									autoComplete: "off",
									title: "Projektlabel fuer die Session; der Workspace wird oben ausgewaehlt (ohne Auswahl /project).",
									value: c,
									onChange: (t) => e.setState({ projectLabel: t.target.value })
								}),
								/* @__PURE__ */ (0, z.jsx)("datalist", {
									id: "project-list",
									children: oe.map((e) => /* @__PURE__ */ (0, z.jsx)("option", { value: e }, e))
								}),
								/* @__PURE__ */ (0, z.jsx)("input", {
									id: "context",
									placeholder: "Kontextrahmen (optional)",
									autoComplete: "off",
									value: T,
									onChange: (e) => E(e.target.value)
								}),
								/* @__PURE__ */ (0, z.jsx)("button", {
									className: "ghost",
									type: "button",
									id: "new-session",
									onClick: () => {
										e.setMonitorTab("sessions"), requestAnimationFrame(() => {
											let e = document.getElementById("chat-name");
											e?.focus(), e?.scrollIntoView?.({ block: "nearest" });
										});
									},
									children: "Session"
								}),
								/* @__PURE__ */ (0, z.jsx)("button", {
									className: "ghost",
									type: "button",
									id: "close-session",
									onClick: async () => {
										if (!o) {
											e.showToast("Keine Session ausgewaehlt");
											return;
										}
										let t = Number(F?.retentionDays) || 30;
										if (globalThis.confirm?.(`Session archivieren? Sie bleibt ${t} Tage wiederherstellbar; die Notizen bleiben erhalten.`)) try {
											await e.closeActiveSession();
										} catch (t) {
											e.showToast("Fehler: " + t.message);
										}
									},
									children: "Archivieren"
								}),
								/* @__PURE__ */ (0, z.jsx)("button", {
									className: "ghost",
									type: "button",
									id: "swarm",
									disabled: y,
									onClick: async () => {
										if (!h.current) {
											if (!S.trim()) e.showToast("Ziel in das Auftragsfeld schreiben"), document.getElementById("task")?.focus();
											else {
												h.current = !0, b(!0);
												try {
													await e.startSwarm({
														goal: S,
														role: D || (M ? "orchestrator" : "")
													}) && w("");
												} catch (t) {
													e.showToast("Fehler: " + t.message);
												} finally {
													h.current = !1, b(!1);
												}
											}
										}
									},
									children: "Schwarm"
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, z.jsxs)("form", {
					id: "boardform",
					onSubmit: async (t) => {
						t.preventDefault();
						try {
							await e.postBoard({
								body: k,
								mentions: j
							}), A(""), ee("");
						} catch (t) {
							e.showToast("Fehler: " + t.message);
						}
					},
					children: [
						/* @__PURE__ */ (0, z.jsx)("input", {
							id: "body",
							placeholder: "Offener Punkt ins Forum",
							autoComplete: "off",
							required: !0,
							value: k,
							onChange: (e) => A(e.target.value)
						}),
						/* @__PURE__ */ (0, z.jsx)("input", {
							id: "mentions",
							placeholder: "pings: crosscheck, editor",
							autoComplete: "off",
							value: j,
							onChange: (e) => ee(e.target.value)
						}),
						/* @__PURE__ */ (0, z.jsx)("button", {
							type: "submit",
							children: "Posten"
						})
					]
				})]
			})]
		})]
	});
}
Object.freeze([
	{
		id: "vector",
		area: "routing",
		owner: "model_scores.vector",
		unit: "rating",
		min: 0,
		max: 1,
		neutral: .5,
		consumer: "vectorScore()",
		meaning: "Gelernter Qualitaetsvektor je Aufgabe, Provider und Modell; 0.5 ist Unwissen, nicht Mittelmaß."
	},
	{
		id: "pool",
		area: "routing",
		owner: "provider_models.weight",
		unit: "preference",
		min: 0,
		max: 10,
		neutral: 1,
		consumer: "preferenceBonus()",
		meaning: "Nutzer-Praeferenz. 0 pausiert, 1 ist neutral, 10 ist maximal +0.27 auf einen Score von 0..~1.3."
	},
	{
		id: "note",
		area: "context",
		owner: "session_notes.weight",
		unit: "trust",
		min: 0,
		max: 1,
		neutral: .5,
		consumer: "noteScore()",
		meaning: "Persistente Notiz. Der Digest rankt nach Gewicht, Rezenz und Evidenz statt nur nach Status."
	},
	{
		id: "promptTier",
		area: "prompt",
		owner: "promptPlan()",
		unit: "share",
		min: 0,
		max: 1,
		neutral: 0,
		consumer: "promptPlan()",
		meaning: "Budgetanteil je Systemprompt-Ebene: P0 Mission/Contract, P1 Rolle, P2 Skills. Board und Session-Kontext laufen nicht ueber promptPlan, sondern ueber sessionDigest-Bytes."
	},
	{
		id: "typography",
		area: "ui",
		owner: "theme.css",
		unit: "step",
		min: 400,
		max: 600,
		neutral: 400,
		consumer: "--fw-1..3",
		meaning: "Schriftschnitt-Stufe. 400 traegt Daten, 500 traegt Labels, 600 traegt Titel; keine Ad-hoc-Werte."
	}
]);
function Dn(e, t, n, r = t) {
	let i = Number(e);
	return Number.isFinite(i) ? Math.max(t, Math.min(n, i)) : r;
}
function On(e) {
	let t = Dn(e, 0, 10, 1);
	return Number(((t - 1) * .03).toFixed(4));
}
function kn(e) {
	return String(Number.isInteger(e) ? e : Number(e.toFixed(2)));
}
function An(e) {
	let t = Dn(e, 0, 10, 1), n = On(t);
	if (t <= 0) return {
		weight: t,
		bonus: n,
		label: "aus",
		neutral: !1,
		off: !0
	};
	let r = n > 0 ? `+${n.toFixed(2)}` : n < 0 ? `−${Math.abs(n).toFixed(2)}` : "neutral";
	return {
		weight: t,
		bonus: n,
		label: `${kn(t)} · ${r}`,
		neutral: n === 0,
		off: !1
	};
}
Object.freeze({
	outcome: .75,
	recency: .15,
	evidence: .1
}), Object.freeze([
	{
		id: "P0",
		share: .35,
		meaning: "Mission, Scope, Abnahme, Contract"
	},
	{
		id: "P1",
		share: .35,
		meaning: "Rollenauftrag"
	},
	{
		id: "P2",
		share: .3,
		meaning: "Skills"
	}
]), Object.freeze({
	contractRejectRate: {
		warn: .05,
		escalate: .15,
		fail: .3,
		consumer: "report-weights + job-ledger (contractValidity)",
		meaning: "Anteil Versuche ohne gueltigen Contract (rejected / attempts)"
	},
	routeRegret: {
		warn: .05,
		escalate: .15,
		fail: .3,
		consumer: "report-weights",
		meaning: "1 - gewaehlter Score / bester Score"
	},
	contextLossRate: {
		warn: .2,
		escalate: .4,
		fail: .6,
		consumer: "report-weights (session.digest)",
		meaning: "Verworfene Notizen / alle Notizen im Digest"
	},
	noteDropHigh: {
		warn: 1,
		escalate: 3,
		fail: 10,
		consumer: "report-weights",
		meaning: "Verworfene Notizen mit Gewicht >= 0.8"
	},
	errorPressure: {
		warn: .35,
		escalate: .6,
		fail: .8,
		consumer: null,
		meaning: "Fehlversuche / Versuche eines Modells"
	},
	contractRetries: {
		warn: 1,
		escalate: 2,
		fail: 3,
		consumer: null,
		meaning: "Format-Korrekturversuche pro Job"
	},
	promptBudgetUse: {
		warn: .8,
		escalate: .95,
		fail: 1.01,
		consumer: "report-weights",
		meaning: "Benutzte Tokens / Budget"
	}
});
// factory/ui/github.js
var jn = { "Content-Type": "application/json" };
function Mn() {
	return "<h2>GitHub</h2><div class=\"cfgbox\" data-section=\"github\"><div class=\"cfgrow\"><span class=\"meta\" id=\"gh-status\">Status wird geladen …</span></div><div class=\"cfgrow\"><button class=\"primary\" id=\"gh-connect\">GitHub verbinden</button><button id=\"gh-refresh\">aktualisieren</button><button class=\"ghost\" id=\"gh-logout\">trennen</button></div><p class=\"meta\">OAuth über diese Daemon-Instanz. Klone und Worktrees liegen unter dem Datenverzeichnis, nie im Projekt.</p><div id=\"gh-repos\"></div><div id=\"gh-available\"></div></div>";
}
function Nn(e) {
	return "<div class=\"hist-row gh-repo\" data-id=\"" + T(e.id) + "\"><b>" + T(e.fullName) + "</b><span class=\"meta\">" + T(e.defaultBranch) + " · verbunden</span><div class=\"cfgrow\"><input class=\"gh-branch\" placeholder=\"Branch für Worktree\" autocomplete=\"off\"><button class=\"gh-add\">Worktree</button><button class=\"gh-list\">anzeigen</button></div><div class=\"meta gh-wt\"></div></div>";
}
function Pn(e) {
	let t = e.primary ? " (Haupt-Klon)" : e.managed ? "" : " (extern)";
	return "<div class=\"gh-wt-row\">" + T(e.branch || (e.detached ? "detached" : "?")) + t + " · " + T(e.path) + (e.managed && !e.primary ? " <button class=\"ghost gh-remove\" data-path=\"" + T(e.path) + "\">entfernen</button>" : "") + "</div>";
}
function Fn(e, t) {
	e && (e.innerHTML = (t || []).map(Pn).join("") || "<span class=\"meta\">Keine Worktrees.</span>");
}
function In(e) {
	let t = w("gh-status");
	t && (t.textContent = e.configured ? e.connected ? "verbunden als " + e.login : "nicht verbunden" : "OAuth nicht konfiguriert: GITHUB_CLIENT_ID und GITHUB_CLIENT_SECRET fehlen", w("gh-connect").disabled = e.connected || !e.configured, w("gh-logout").disabled = !e.connected, w("gh-refresh").disabled = !e.configured && !e.connected, w("gh-repos").innerHTML = (e.repos || []).map(Nn).join("") || "<p class=\"meta\">Kein Repository verbunden.</p>");
}
async function Ln() {
	try {
		In(await P("/api/github/status"));
	} catch (e) {
		F(e, "GitHub-Status");
	}
}
async function Rn() {
	let e = w("gh-available");
	if (e) {
		e.innerHTML = "<p class=\"meta\">Repositories werden geladen …</p>";
		try {
			let t = await P("/api/github/repos");
			e.innerHTML = (t.repos || []).map((e) => "<div class=\"hist-row\"><b>" + T(e.fullName) + "</b><span class=\"meta\">" + (e.private ? "privat" : "oeffentlich") + " · " + T(e.defaultBranch) + "</span>" + (e.connected ? "<span class=\"meta\">verbunden</span>" : "<button class=\"gh-connect-repo\" data-name=\"" + T(e.fullName) + "\">verbinden</button>") + "</div>").join("") || "<p class=\"meta\">Keine Repositories sichtbar.</p>", t.truncated && (e.innerHTML += "<p class=\"meta\">Liste bei 500 Repositories gekappt.</p>");
		} catch (t) {
			e.innerHTML = "", F(t, "Repository-Liste");
		}
	}
}
async function zn() {
	let e = w("gh-repos"), t = w("gh-available");
	e && t && (w("gh-connect").addEventListener("click", async () => {
		let e = window.open("", "_blank", "width=520,height=720");
		try {
			let t = await P("/api/github/oauth/start", {
				method: "POST",
				headers: jn,
				body: "{}"
			});
			e && (e.location = t.url), A("GitHub-Fenster geoeffnet; danach „aktualisieren“ druecken");
		} catch (t) {
			e && e.close(), F(t, "GitHub verbinden");
		}
	}), w("gh-refresh").addEventListener("click", async () => {
		await Ln(), await Rn();
	}), w("gh-logout").addEventListener("click", async () => {
		try {
			await P("/api/github/logout", {
				method: "POST",
				headers: jn,
				body: "{}"
			}), w("gh-available").innerHTML = "", await Ln(), A("GitHub getrennt");
		} catch (e) {
			F(e, "GitHub trennen");
		}
	}), e.addEventListener("click", async (e) => {
		let t = e.target.closest(".gh-repo");
		if (!t) return;
		let n = t.dataset.id;
		try {
			if (e.target.closest(".gh-add")) {
				let e = t.querySelector(".gh-branch")?.value.trim() || "", r = await P("/api/github/repos/" + encodeURIComponent(n) + "/worktrees", {
					method: "POST",
					headers: jn,
					body: JSON.stringify({ branch: e })
				});
				Fn(t.querySelector(".gh-wt"), r.worktrees), A("Worktree: " + r.worktree.branch);
			} else if (e.target.closest(".gh-list")) {
				let e = await P("/api/github/repos/" + encodeURIComponent(n) + "/worktrees");
				Fn(t.querySelector(".gh-wt"), e.worktrees);
			} else if (e.target.closest(".gh-remove")) {
				let r = e.target.closest(".gh-remove").dataset.path;
				await P("/api/github/repos/" + encodeURIComponent(n) + "/worktrees?path=" + encodeURIComponent(r), { method: "DELETE" });
				let i = await P("/api/github/repos/" + encodeURIComponent(n) + "/worktrees");
				Fn(t.querySelector(".gh-wt"), i.worktrees), A("Worktree entfernt");
			}
		} catch (e) {
			F(e, "Worktree");
		}
	}), t.addEventListener("click", async (e) => {
		let t = e.target.closest(".gh-connect-repo");
		if (t) try {
			await P("/api/github/repos/connect", {
				method: "POST",
				headers: jn,
				body: JSON.stringify({ fullName: t.dataset.name })
			}), await Ln(), await Rn(), A("Repository verbunden: " + t.dataset.name);
		} catch (e) {
			F(e, "Repository verbinden");
		}
	}), await Ln());
}
// factory/ui/config.js
var Bn = "";
function Vn(e) {
	let t = Number(e);
	return Number.isFinite(t) ? t === 0 ? "$0" : "$" + (t < .01 ? t.toFixed(4) : t.toFixed(2)) : "?";
}
function Hn(e) {
	return e.free ? "free" : e.priceIn === null || e.priceIn === void 0 || e.priceOut === null || e.priceOut === void 0 ? "Preis n/a" : Vn(e.priceIn) + " / " + Vn(e.priceOut) + " · 1M";
}
function Un(e) {
	let t = Number(e.weight);
	return Number.isFinite(t) ? t : 1;
}
async function Wn(e) {
	try {
		let t = await P("/api/config"), n = t.providers || [], r = n.find((n) => n.id === (e || t.provider?.id)) || n[0] || {}, i = r.models || [], a = (t.provider?.id === r.id ? t.model : r.defaultModel) || i[0]?.id || "", o = i.find((e) => e.id === a)?.contextWindow, s = r.id === t.provider?.id && t.provider?.baseUrl || r.baseUrl, c = [...new Set(r.keyEnv || [])], l = (r.keyEnv || []).find((e) => t.keys.some((t) => t.name === e && t.set)) || "", u = c.includes(Bn) ? Bn : l, d = "<option value=\"\"" + (u ? "" : " selected") + ">ohne Key (lokal)</option>" + c.map((e) => {
			let n = t.keys.find((t) => t.name === e) || {
				name: e,
				set: !1,
				count: 0
			};
			return "<option value=\"" + T(e) + "\"" + (e === u ? " selected" : "") + ">" + T(e) + " · " + (n.set ? T(n.source || "gesetzt") : "leer") + "</option>";
		}).join(""), f = (e, t) => {
			let n = Un(e), r = e.stale === !0, i = r || n <= 0, a = An(n), o = t ? r ? "stale" : a.off ? "aus" : a.label : "—", s = e.contextWindow ? e.contextWindow + " ctx" : "ctx n/a";
			return "<div class=\"pool-row" + (t && i ? " is-off" : "") + "\" data-id=\"" + T(e.id) + "\" data-pool=\"" + (t ? "1" : "0") + "\"><span class=\"pool-main\"><b class=\"pool-id\" title=\"" + T(e.id) + "\">" + T(e.id) + "</b><span class=\"pool-meta\">" + T(Hn(e)) + " · " + T(s) + "</span></span><span class=\"pool-state" + (r ? " is-stale" : i ? " is-off" : "") + "\"" + (r ? " title=\"vom Provider nicht mehr gemeldet; + Pool mit Gewicht reaktiviert\"" : "") + ">" + T(o) + "</span><span class=\"pool-act\">" + (t ? "<input class=\"pool-weight\" data-model=\"" + T(e.id) + "\" type=\"number\" min=\"0\" max=\"10\" step=\"0.5\" value=\"" + T(String(n)) + "\" aria-label=\"Gewicht " + T(e.id) + "\"><button class=\"ghost pool-remove\" data-model=\"" + T(e.id) + "\" title=\"aus dem Pool nehmen\">×</button>" : "<button class=\"ghost pool-add\" data-model=\"" + T(e.id) + "\" title=\"in den Pool aufnehmen\">+ Pool</button>") + "</span></div>";
		}, p = (e, t, n) => n.length ? "<div class=\"cfg-pool-group\" data-section=\"" + e + "\" data-group=\"" + T(t) + "\"><div class=\"pool-group-label\">" + T(t) + " · " + n.length + "</div>" + n.map((t) => f(t, e === "pool")).join("") + "</div>" : "", m = (e, t, n) => {
			let r = n.filter((e) => e.free), i = n.filter((e) => !e.free);
			return "<section class=\"pool-section\" data-section=\"" + e + "\"><h3 class=\"pool-title\">" + T(t) + " <span>" + n.length + "</span></h3>" + (n.length ? p(e, "free", r) + p(e, "bezahlt / Preis unbekannt", i) : "<div class=\"meta\">nichts</div>") + "</section>";
		}, h = {
			models: i,
			filter: ""
		}, g = (e) => ((e.providers || []).find((e) => e.id === r.id) || {}).models || [], _ = (e) => {
			let t = h.filter.trim().toLowerCase();
			return !t || e.id.toLowerCase().includes(t) || Hn(e).toLowerCase().includes(t) || e.free && "free".includes(t);
		}, v = (e, t) => P(e, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				provider: r.id,
				...t
			})
		}), y = async (e, t) => {
			try {
				let n = await v("/api/config/models", e);
				return h.models = g(n), S(), A(t), !0;
			} catch (e) {
				return F(e, "Modell"), !1;
			}
		};
		function b() {
			document.querySelectorAll(".pool-weight").forEach((e) => {
				e.addEventListener("change", async () => {
					let t = e.getAttribute("data-model"), n = e.value.trim(), r = /^\d+(\.\d+)?$/.test(n) ? Number(n) : NaN;
					!Number.isFinite(r) || r < 0 || r > 10 ? (e.value = String(Un(h.models.find((e) => e.id === t))), A("Gewicht unverändert (0–10): " + t)) : await y({
						model: t,
						weight: r
					}, "Gewicht gespeichert: " + t) || (e.value = String(Un(h.models.find((e) => e.id === t))));
				});
			}), document.querySelectorAll(".pool-add").forEach((e) => {
				e.addEventListener("click", async () => {
					let t = e.getAttribute("data-model");
					await y({
						model: t,
						pool: !0
					}, "im Pool: " + t);
				});
			}), document.querySelectorAll(".pool-remove").forEach((e) => {
				e.addEventListener("click", async () => {
					let t = e.getAttribute("data-model");
					try {
						let e = await v("/api/config/models/remove", { model: t });
						h.models = g(e), S(), A("aus dem Pool: " + t);
					} catch (e) {
						F(e, "Entfernen");
					}
				});
			});
		}
		function x() {
			let e = w("cfg-model-list");
			e && (e.innerHTML = h.models.map((e) => {
				let t = [Hn(e), e.contextWindow ? e.contextWindow + " ctx" : ""].filter(Boolean).join(" · ");
				return "<option value=\"" + T(e.id) + "\">" + T(t) + "</option>";
			}).join(""));
		}
		function S() {
			let e = h.models.filter((e) => e.pool === !0), t = h.models.filter((e) => e.pool !== !0);
			w("cfg-pool-list").innerHTML = m("pool", "im Pool", e.filter(_)) + m("available", "verfügbar", t.filter(_));
			let n = h.models.filter((e) => e.free).length;
			w("cfg-pool-count").textContent = e.length + " im Pool · " + t.length + " verfügbar · " + n + " free", x(), b();
		}
		w("drawer-title").textContent = "Konfiguration", w("drawer-body").innerHTML = "<div class=\"kv\"><span>Provider</span><span>" + T(r.name || "—") + (r.free ? " · free" : "") + "</span><span>Modell</span><span>" + T(a) + "</span><span>Endpunkt</span><span>" + T(t.baseUrlHost) + "</span><span>Keys aktiv</span><span>" + T(String(t.effective)) + "</span><span>Overlay</span><span>" + T(t.envFile) + "</span></div><h2>Provider</h2><div class=\"cfgbox\"><select id=\"cfg-provider\" aria-label=\"Provider\">" + n.map((e) => "<option value=\"" + T(e.id) + "\"" + (e.id === r.id ? " selected" : "") + (e.retired ? " disabled" : "") + ">" + T(e.name) + (e.retired ? " · retired" : e.auth === "none" ? " · lokal" : e.available ? " · Key" : " · kein Key") + "</option>").join("") + "</select><input id=\"cfg-model\" list=\"cfg-model-list\" value=\"" + T(a) + "\" placeholder=\"Modell-ID\"><datalist id=\"cfg-model-list\"></datalist><input id=\"cfg-base\" value=\"" + T(s || "") + "\" placeholder=\"Base-URL (nur custom)\"" + (r.id === "custom" ? "" : " readonly") + "><div class=\"cfgrow\"><button class=\"primary\" id=\"cfg-provider-save\"" + (r.retired ? " disabled" : "") + ">aktivieren</button></div><div class=\"meta\">" + (r.retired ? "retired, nicht aktivierbar" : r.auth === "none" ? "lokal, kein Key nötig · Erreichbarkeit ungeprüft" : r.available ? "Key vorhanden" : "kein Key hinterlegt") + " · " + (r.free ? "free tier" : "kostenpflichtig") + " · " + T(String(o ?? r.contextWindow ?? "?")) + " ctx" + (r.source ? " · Quelle " + T(r.source) : "") + "</div><div class=\"meta\">" + T(r.notes || "") + "</div>" + (t.modelValid === !1 && r.id === t.provider?.id ? "<div class=\"meta\">Modell nicht im Pool; aktiv ist " + T(t.model) + "</div>" : "") + "</div><h2>Modell-Pool</h2><div class=\"cfgbox\"><div class=\"cfgrow\"><button class=\"primary\" id=\"cfg-models-fetch\"" + (r.retired ? " disabled" : "") + ">Modelle laden (live)</button><span class=\"meta\" id=\"cfg-pool-count\">" + T(String(i.length)) + " im Katalog</span></div><p class=\"meta\">Fetch fragt die echte <code>/models</code>-API ab und füllt nur „verfügbar“. In den Pool kommt ein Modell erst über <b>+ Pool</b>. Gewicht 0 pausiert, 1 ist neutral, 10 ist maximal <b>+0.27</b> Score — kein Faktor 10. Geroutet wird nur, was im Pool liegt und Gewicht &gt; 0 hat. Preise erscheinen, wenn der Provider sie liefert; free ist eine eigene Kategorie.</p><p class=\"meta\">Router: " + T(t.routeStrategy || "spread") + " · das Modell oben ist Präferenz; ein Job-Modell pinnt weiterhin</p><div class=\"cfg-add\"><div class=\"pool-group-label\">Modell manuell hinzufügen</div><input id=\"cfg-new-model\" placeholder=\"Modell-ID (vendor/model oder model:free)\" autocomplete=\"off\"><input id=\"cfg-new-ctx\" type=\"number\" min=\"1\" placeholder=\"Kontextfenster (optional)\"><label class=\"meta\"><input id=\"cfg-new-free\" type=\"checkbox\"> free</label><div class=\"cfgrow\"><button class=\"ghost\" id=\"cfg-model-add\">hinzufügen</button></div></div><input id=\"cfg-model-filter\" placeholder=\"Pool filtern (ID, Preis, free)\" autocomplete=\"off\"><div id=\"cfg-pool-list\" class=\"pool-list\"></div></div>" + Mn() + "<h2>Schlüssel</h2><div class=\"hist\">" + t.keys.map((e) => "<div class=\"hist-row\"><b>" + T(e.name) + "</b><span>" + (e.set ? "gesetzt" : e.blocked ? "blockiert" : "leer") + "</span><span>" + T(e.source || "—") + "</span><span>" + T(String(e.count)) + "</span></div>").join("") + "</div><h2>Setzen</h2><div class=\"cfgbox\"><select id=\"cfg-name\" aria-label=\"Schlüsselname\">" + d + "</select><div id=\"cfg-key-list\" class=\"key-list\"></div><input id=\"cfg-value\" type=\"password\" autocomplete=\"off\" placeholder=\"Ein Key pro Feld\"><div class=\"cfgrow\"><button class=\"primary\" id=\"cfg-add\">+ ADD</button><button class=\"ghost\" id=\"cfg-test\">testen</button><button class=\"ghost\" id=\"cfg-del\">Slot leeren</button></div><div class=\"meta\" id=\"cfg-key-hint\"></div><pre id=\"cfg-out\" class=\"meta\"></pre></div><div class=\"meta\" style=\"margin-top:10px\">Chips zeigen die Overlay-Liste, nicht fremde Prozess-/Projektwerte. Test ist ein echter Aufruf: Modelle + 1 Completion-Token, Prompt zaehlt mit; bei Listen der erste Key. Das Feld wird direkt geprueft und nicht gespeichert. Werte werden nie angezeigt.</div>", w("drawer").classList.add("open"), w("drawer").setAttribute("aria-hidden", "false"), S();
		let C = w("cfg-out");
		w("cfg-provider").addEventListener("change", () => Wn(w("cfg-provider").value)), w("cfg-provider-save").addEventListener("click", async () => {
			let e = w("cfg-provider").value, t = w("cfg-model").value.trim(), n = w("cfg-base").value.trim();
			try {
				let r = await P("/api/config/provider", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						provider: e,
						model: t,
						baseUrl: e === "custom" ? n : ""
					})
				});
				A(r.blocked ? "Overlay geschrieben, aber Prozesswert aktiv: " + r.active : r.routable === !1 ? "Provider aktiv, Modell aber pausiert (Gewicht 0): " + r.active : "Provider aktiv: " + r.active), Wn(e);
			} catch (e) {
				F(e, "Provider");
			}
		}), w("cfg-models-fetch").addEventListener("click", async () => {
			let e = w("cfg-models-fetch");
			e.disabled = !0, e.textContent = "lade /models …";
			try {
				let e = await v("/api/config/models/fetch");
				h.models = g(e), S();
				let t = e.fetched, n = t.stale ? ", " + t.stale + " stale" : "";
				A("Live: " + t.total + " gemeldet (" + t.added + " neu, " + t.updated + " aktualisiert" + n + ") · " + t.pool + " im Pool");
			} catch (e) {
				F(e, "Fetch");
			} finally {
				e.disabled = !1, e.textContent = "Modelle laden (live)";
			}
		}), w("cfg-model-add").addEventListener("click", async () => {
			let e = w("cfg-new-model").value.trim();
			if (!e) {
				A("Modell-ID fehlt");
				return;
			}
			let t = Number(w("cfg-new-ctx").value);
			await y({
				model: e,
				pool: !0,
				...Number.isFinite(t) && t > 0 ? { contextWindow: t } : {},
				free: w("cfg-new-free").checked
			}, "im Pool: " + e) && (w("cfg-new-model").value = "");
		}), w("cfg-model-filter").addEventListener("input", () => {
			h.filter = w("cfg-model-filter").value, S();
		});
		let E = () => {
			let e = w("cfg-name").value;
			Bn = e;
			let n = (t.keys || []).find((t) => t.name === e) || {}, i = Number(n.overlayCount || 0), a = Math.min(10, Number(r.total || 0)), o = w("cfg-key-list"), s = [];
			for (let e = 0; e < i; e += 1) s.push("<span class=\"key-chip\">Key " + (e + 1) + "<button type=\"button\" data-key-remove=\"" + e + "\" title=\"Key " + (e + 1) + " aus dem Overlay entfernen\">×</button></span>");
			i || s.push("<span class=\"key-chip empty\">keine Overlay-Keys</span>"), o.innerHTML = s.join(""), o.querySelectorAll("[data-key-remove]").forEach((t) => {
				t.addEventListener("click", async () => {
					let n = Number(t.getAttribute("data-key-remove"));
					if (e) try {
						await P("/api/config/key/remove", {
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({
								name: e,
								index: n
							})
						}), Bn = e, A("Key " + (n + 1) + " aus dem Overlay entfernt: " + e), Wn(r.id);
					} catch (e) {
						F(e, "Key entfernen");
					}
				});
			}), w("cfg-key-hint").textContent = a >= 10 ? "Maximal 10 Keys pro Provider (" + i + " in diesem Slot). Entferne zuerst einen Key." : i + " Overlay-Key(s) in diesem Slot · " + a + " / 10 pro Provider · ein Key pro Feld, keine Kommas.", w("cfg-add").disabled = a >= 10;
		};
		E(), w("cfg-name").addEventListener("change", E), w("cfg-add").addEventListener("click", async () => {
			let e = w("cfg-name").value;
			if (!e) {
				A("Kein Key-Name ausgewählt");
				return;
			}
			let t = w("cfg-value").value.trim();
			if (!t) A("Wert fehlt");
			else try {
				await P("/api/config/key/add", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						name: e,
						value: t
					})
				}), w("cfg-value").value = "", Bn = e, A("hinzugefuegt: " + e), Wn(r.id);
			} catch (e) {
				F(e, "Key hinzufuegen");
			}
		}), w("cfg-test").addEventListener("click", async () => {
			let e = w("cfg-name").value;
			C.textContent = "teste " + e + " …";
			try {
				let t = w("cfg-value").value.trim(), n = {
					name: e,
					provider: r.id,
					model: w("cfg-model").value.trim()
				};
				t && (n.value = t);
				let i = await P("/api/config/test", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(n)
				});
				C.textContent = "Verdikt: " + i.verdict + (i.source ? " (" + i.source + ")" : "") + "\n" + i.checks.map((e) => e.check + "  " + (e.status || "—") + "  " + e.ms + "ms  " + (e.ok ? "ok" : "FEHLER") + "  " + (e.detail || "")).join("\n");
			} catch (e) {
				C.textContent = "Test: " + e.message;
			}
		}), w("cfg-del").addEventListener("click", async () => {
			let e = w("cfg-name").value;
			if (!e) A("Kein Key-Name ausgewählt");
			else try {
				await P("/api/config/key/" + encodeURIComponent(e), { method: "DELETE" }), A("entfernt: " + e), Wn();
			} catch (e) {
				F(e, "Entfernen");
			}
		}), zn();
	} catch (e) {
		F(e, "Konfiguration nicht lesbar");
	}
}
// factory/web/GithubPanel.jsx
function Gn({ store: e }) {
	let t = (0, _.useRef)(null);
	return (0, _.useEffect)(() => {
		let n = t.current;
		if (n) return n.innerHTML = Mn(), zn().catch((t) => {
			e.showToast?.("GitHub nicht lesbar: " + (t?.message || t));
		}), () => {
			n.innerHTML = "";
		};
	}, [e]), /* @__PURE__ */ (0, z.jsx)("div", {
		className: "l4-github",
		ref: t
	});
}
// factory/web/DrawerHost.jsx
function Kn({ spec: e, craftedBy: t }) {
	let n = xt(e), r = St(n.auraShape, 12, 12, 8.5);
	return /* @__PURE__ */ (0, z.jsxs)("div", {
		className: `skill-fx-preview preset-${n.preset}`,
		style: {
			"--fx-c1": n.primaryColor,
			"--fx-c2": n.secondaryColor,
			"--fx-dur": `${n.durationMs}ms`
		},
		children: [
			/* @__PURE__ */ (0, z.jsxs)("svg", {
				width: "16",
				height: "16",
				viewBox: "0 0 24 24",
				"aria-hidden": "true",
				style: { flex: "none" },
				children: [r ? /* @__PURE__ */ (0, z.jsx)("path", {
					d: r,
					fill: "none",
					stroke: n.primaryColor,
					strokeWidth: "2"
				}) : /* @__PURE__ */ (0, z.jsx)("circle", {
					cx: "12",
					cy: "12",
					r: "8",
					fill: "none",
					stroke: n.primaryColor,
					strokeWidth: "2"
				}), /* @__PURE__ */ (0, z.jsx)("circle", {
					cx: "12",
					cy: "12",
					r: "3",
					fill: n.secondaryColor
				})]
			}),
			/* @__PURE__ */ (0, z.jsxs)("span", { children: [
				n.label,
				" (",
				n.preset,
				")"
			] }),
			t === "outjob_model" ? /* @__PURE__ */ (0, z.jsx)("span", {
				className: "skill-outjob-tag",
				children: "Outjob"
			}) : null
		]
	});
}
function qn({ role: e, owner: t, state: n }) {
	return /* @__PURE__ */ (0, z.jsxs)("div", {
		className: "dossier",
		children: [/* @__PURE__ */ (0, z.jsx)(nn, {
			role: e,
			size: 46
		}), /* @__PURE__ */ (0, z.jsxs)("div", { children: [/* @__PURE__ */ (0, z.jsx)("span", {
			className: "dossier-name",
			children: pe(e)
		}), /* @__PURE__ */ (0, z.jsxs)("span", {
			className: "dossier-role",
			children: [
				e,
				t ? ` · ${t}` : "",
				n ? ` · ${n}` : ""
			]
		})] })]
	});
}
function Jn({ job: e, store: t }) {
	let [n, r] = (0, _.useState)(!1), i = String(e.jobKind || "work") === "skill_outjob", a = Array.isArray(e.activatedSkills) ? e.activatedSkills : [], o = !i && e.state === "complete" && Number(e.exit || 0) === 0 && !!t?.triggerSkillOutjob, s = async () => {
		if (t?.triggerSkillOutjob && !n) {
			r(!0);
			try {
				await t.triggerSkillOutjob(e.id, { force: !0 });
			} catch (e) {
				t.showToast?.("Fehler: " + e.message);
			} finally {
				r(!1);
			}
		}
	}, c = [
		["Status", `${e.status || e.state}${e.exit === void 0 ? "" : ` · exit ${e.exit}`}`],
		...i ? [["Typ", `Skill-Schmiede Outjob${e.sourceJobId ? ` · Quelle ${String(e.sourceJobId).slice(-8)}` : ""}`]] : [],
		["Modell", e.model || "—"],
		["Erstellt", he(e.createdAt)],
		["Beendet", he(e.finishedAt)],
		...e.error ? [["Fehler", e.error]] : [],
		["Contract", e.contractError ? `ungültig: ${e.contractError}` : e.contract ? "ok" : "—"],
		["Agent", e.agentId || "—"],
		["Session", e.sessionId || "—"],
		["Workspace", e.workspace || "— (Standard /project)"],
		["Key", e.key || "—"],
		["Kontext", `${e.contextBytes || 0} B von ${e.contextWindow || 0} tok`],
		["Thread", e.threadId || "—"]
	];
	return /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [
		/* @__PURE__ */ (0, z.jsx)(qn, {
			role: e.role,
			owner: "",
			state: String(e.status || e.state)
		}),
		/* @__PURE__ */ (0, z.jsx)("div", {
			className: "kv",
			children: c.map(([e, t]) => /* @__PURE__ */ (0, z.jsxs)(_.Fragment, { children: [/* @__PURE__ */ (0, z.jsx)("span", { children: e }), /* @__PURE__ */ (0, z.jsx)("span", {
				className: e === "Fehler" ? "bad" : void 0,
				children: t
			})] }, e))
		}),
		a.length ? /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [/* @__PURE__ */ (0, z.jsx)("h2", { children: "⚡ Fähigkeit aktiviert (Skill-Injekt)" }), /* @__PURE__ */ (0, z.jsx)("div", {
			className: "job-activated-list",
			children: a.map((e, t) => {
				let n = xt(e.animationSpec);
				return /* @__PURE__ */ (0, z.jsxs)("div", {
					className: "job-activated-card",
					style: {
						"--fx-c1": n.primaryColor,
						"--fx-c2": n.secondaryColor,
						"--fx-dur": `${n.durationMs}ms`
					},
					children: [
						/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "job-activated-head",
							children: [/* @__PURE__ */ (0, z.jsxs)("b", { children: [
								"⚡ Fähigkeit aktiviert: ",
								e.skillName,
								" (Lv.",
								e.level || 1,
								")"
							] }), e.matchReason ? /* @__PURE__ */ (0, z.jsx)("span", {
								className: "job-activated-pill",
								children: e.matchReason
							}) : null]
						}),
						/* @__PURE__ */ (0, z.jsx)(Kn, {
							spec: n,
							craftedBy: e.isSecretPower ? "secret" : ""
						}),
						e.directive ? /* @__PURE__ */ (0, z.jsx)("div", {
							className: "skill-card-directive",
							children: e.directive
						}) : null
					]
				}, e.skillKey || e.skillName || t);
			})
		})] }) : null,
		o ? /* @__PURE__ */ (0, z.jsx)("div", {
			style: { margin: "6px 0 12px" },
			children: /* @__PURE__ */ (0, z.jsx)("button", {
				type: "button",
				className: "ghost",
				disabled: n,
				onClick: s,
				children: n ? "⚒ Skill-Outjob wird gestartet…" : "⚒ Skill-Outjob jetzt ausführen"
			})
		}) : null,
		/* @__PURE__ */ (0, z.jsx)("h2", { children: "Auftrag" }),
		/* @__PURE__ */ (0, z.jsx)("pre", { children: e.task || "" }),
		e.context ? /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [/* @__PURE__ */ (0, z.jsx)("h2", { children: "Kontext" }), /* @__PURE__ */ (0, z.jsx)("pre", { children: String(e.context).slice(0, 4e3) })] }) : null,
		/* @__PURE__ */ (0, z.jsx)("h2", { children: "Contract" }),
		/* @__PURE__ */ (0, z.jsx)("pre", { children: JSON.stringify(e.contract, null, 2) || "null" }),
		/* @__PURE__ */ (0, z.jsx)("h2", { children: "Ergebnis" }),
		/* @__PURE__ */ (0, z.jsx)("pre", { children: e.resultPreview || "(kein Ergebnis)" })
	] });
}
function Yn({ agent: e, skillPool: t, store: n }) {
	let [r, i] = (0, _.useState)(""), [a, o] = (0, _.useState)(!1);
	if (!t) return null;
	let s = Math.max(4, Math.min(6, Number(t.capacity || 4))), c = Number(t.used || 0), l = Array.isArray(t.skills) ? t.skills : [], u = Array.isArray(t.preferredDirections) ? t.preferredDirections : [], d = Array.isArray(t.fusionCandidates) ? t.fusionCandidates : [], f = t.workMetrics || {}, p = Array.isArray(t.comboStats) ? t.comboStats : [], m = Number(t.skillFrequencyBoost ?? f.skillFrequencyBoost ?? 1), h = {
		"design-editor": "Design-Editor (Canvas & React)",
		"engine-editor": "Engine-Editor (Runtime & State)",
		"orchestrator-command": "Orchestrator (Delegation & Spawn)",
		"team-lead-design": "Team-Lead · Design",
		"team-lead-engine": "Team-Lead · Engine",
		"team-lead-qa": "Team-Lead · Prüfung",
		"atomizer-role": "Atomizer (Schnitt)",
		"compress-role": "Compressor (Kontext)",
		"distill-role": "Distill (Destillat)"
	}[t.specialization || f.specialization] || "", g = f.trendState === "rising" ? "steigend" : f.trendState === "declining" ? "fallend" : f.trackedRuns >= 2 ? "flach" : "neu", v = async (t) => {
		if (n?.fuseAgentSkills && !r) {
			i(t.id || "fuse");
			try {
				await n.fuseAgentSkills(e.id, t.skillIds);
			} catch (e) {
				n.showToast?.("Fehler: " + e.message);
			} finally {
				i("");
			}
		}
	};
	return /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [
		/* @__PURE__ */ (0, z.jsxs)("div", {
			className: "skill-section-head",
			children: [/* @__PURE__ */ (0, z.jsxs)("h2", { children: [
				"Skill-Pool (",
				c,
				" / ",
				s,
				" Slots voll)"
			] }), /* @__PURE__ */ (0, z.jsx)("button", {
				type: "button",
				className: "ghost skill-autofuse-toggle" + (t.autoFuse ? " on" : ""),
				disabled: a,
				onClick: async () => {
					if (n?.toggleAgentAutoFuse && !a) {
						o(!0);
						try {
							await n.toggleAgentAutoFuse(e.id, !t.autoFuse);
						} catch (e) {
							n.showToast?.("Fehler: " + e.message);
						} finally {
							o(!1);
						}
					}
				},
				children: t.autoFuse ? "Auto-Fusion: AN" : "Auto-Fusion: AUS"
			})]
		}),
		/* @__PURE__ */ (0, z.jsxs)("div", {
			className: "skill-telemetry-bar",
			"aria-label": "Arbeits-Telemetrie und Skill-Frequenz",
			children: [
				h ? /* @__PURE__ */ (0, z.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, z.jsx)("span", { children: "Bereich" }), /* @__PURE__ */ (0, z.jsx)("b", { children: h })]
				}) : null,
				/* @__PURE__ */ (0, z.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, z.jsx)("span", { children: "Median Q / E" }), /* @__PURE__ */ (0, z.jsxs)("b", { children: [
						Math.round((f.medianQuality ?? .5) * 100),
						"% / ",
						Math.round((f.medianEfficiency ?? .5) * 100),
						"%"
					] })]
				}),
				/* @__PURE__ */ (0, z.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, z.jsx)("span", { children: "Tendenz" }), /* @__PURE__ */ (0, z.jsxs)("b", {
						className: f.stagnating ? "is-warn" : f.trendState === "rising" ? "is-good" : "",
						children: [g, f.trackedRuns >= 2 ? ` (${f.trendDelta >= 0 ? "+" : ""}${Number(f.trendDelta || 0).toFixed(2)})` : ""]
					})]
				}),
				/* @__PURE__ */ (0, z.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, z.jsx)("span", { children: "Skill-Frequenz" }), /* @__PURE__ */ (0, z.jsxs)("b", {
						className: m > 1 ? "is-boost" : "",
						children: ["×", m.toFixed(2)]
					})]
				})
			]
		}),
		u.length ? /* @__PURE__ */ (0, z.jsxs)("div", {
			className: "skill-dir-row",
			"aria-label": "Bevorzugte Skill-Richtungen",
			children: [/* @__PURE__ */ (0, z.jsx)("span", {
				className: "skill-dir-kicker",
				children: "Stärken:"
			}), u.map((e) => /* @__PURE__ */ (0, z.jsxs)("span", {
				className: "skill-dir-badge",
				children: [
					e.icon,
					" ",
					e.label
				]
			}, e.id))]
		}) : null,
		/* @__PURE__ */ (0, z.jsx)("div", {
			className: "skill-grid",
			children: Array.from({ length: s }, (e, t) => {
				let n = l[t];
				if (!n) return /* @__PURE__ */ (0, z.jsxs)("div", {
					className: "skill-card is-empty",
					children: [/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "skill-card-head",
						children: [/* @__PURE__ */ (0, z.jsx)("span", {
							className: "skill-card-icon",
							children: "+"
						}), /* @__PURE__ */ (0, z.jsxs)("b", { children: ["Leerer Slot ", t + 1] })]
					}), /* @__PURE__ */ (0, z.jsx)("div", {
						className: "meta",
						children: "Frei für den nächsten Lernimpuls"
					})]
				}, `empty-${t}`);
				let r = Math.max(4, Math.min(100, Number(n.progressPct || 0))), i = xt(n.animationSpec), a = n.lastActivatedAt ? new Date(n.lastActivatedAt).getTime() : 0, o = a > 0 && Date.now() - a < 3e4, s = Array.isArray(n.triggers) ? n.triggers.slice(0, 4) : [];
				return /* @__PURE__ */ (0, z.jsxs)("div", {
					className: "skill-card" + (n.isSecretPower ? " is-secret" : "") + (o ? " is-activated" : ""),
					style: {
						"--fx-c1": i.primaryColor,
						"--fx-c2": i.secondaryColor,
						"--fx-dur": `${i.durationMs}ms`
					},
					children: [
						/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "skill-card-head",
							children: [
								/* @__PURE__ */ (0, z.jsx)("span", {
									className: "skill-card-icon",
									children: n.icon || "◆"
								}),
								/* @__PURE__ */ (0, z.jsx)("b", {
									title: n.name,
									children: n.name
								}),
								n.isWorkstyle ? /* @__PURE__ */ (0, z.jsx)("span", {
									className: "skill-workstyle-tag",
									children: "Arbeitsweise"
								}) : null,
								/* @__PURE__ */ (0, z.jsxs)("span", {
									className: "skill-lvl-tag",
									children: ["Lv.", n.level]
								})
							]
						}),
						/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "skill-card-meta",
							children: [
								n.originWork,
								" · Gewicht ",
								Number(n.impactWeight ?? 1).toFixed(2),
								" · Nutzen ",
								Math.round(Number(n.utilityScore ?? .5) * 100),
								"% · ",
								n.activationCount || 0,
								"× aktiv"
							]
						}),
						/* @__PURE__ */ (0, z.jsx)(Kn, {
							spec: i,
							craftedBy: n.craftedBy
						}),
						s.length ? /* @__PURE__ */ (0, z.jsx)("div", {
							className: "skill-trigger-row",
							children: s.map((e) => /* @__PURE__ */ (0, z.jsx)("span", {
								className: "skill-trigger-pill",
								children: e
							}, e))
						}) : null,
						n.directive ? /* @__PURE__ */ (0, z.jsx)("div", {
							className: "skill-card-directive",
							children: n.directive
						}) : null,
						n.isSecretPower && n.fusedFrom?.length ? /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "skill-secret-src",
							children: ["⚡ Bund: ", n.fusedFrom.join(" + ")]
						}) : null,
						/* @__PURE__ */ (0, z.jsx)("div", {
							className: "xp-bar skill-xp-bar",
							title: `${r}% bis Lv.${n.level + 1}`,
							children: /* @__PURE__ */ (0, z.jsx)("i", { style: { width: `${r}%` } })
						}),
						/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "skill-card-foot",
							children: [/* @__PURE__ */ (0, z.jsxs)("span", { children: [
								n.xp,
								" / ",
								n.nextXp,
								" Skill-XP"
							] }), /* @__PURE__ */ (0, z.jsx)("span", { children: n.domainLabel || n.domain })]
						})
					]
				}, n.id || n.skillKey);
			})
		}),
		/* @__PURE__ */ (0, z.jsxs)("div", {
			className: "skill-fusion-box" + (t.fusionReady ? " is-ready" : ""),
			children: [/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "skill-fusion-head",
				children: [/* @__PURE__ */ (0, z.jsx)("b", { children: "⚡ Secret Power Fusion" }), /* @__PURE__ */ (0, z.jsx)("span", {
					className: "meta",
					children: t.fusionReady ? "Redundanzen oder Synergien bereit" : d.length ? "Kompatible Skills können gebündelt werden" : "Mind. 2 verwandte Skills nötig"
				})]
			}), d.length ? d.slice(0, 3).map((e) => /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "skill-fusion-row",
				children: [/* @__PURE__ */ (0, z.jsxs)("div", {
					className: "skill-fusion-info",
					children: [/* @__PURE__ */ (0, z.jsxs)("b", { children: [
						"⚡ ",
						e.targetName,
						" (Lv.",
						e.resultingLevel,
						")"
					] }), /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "meta",
						children: [
							e.sourceNames.join(" + "),
							" · ",
							e.reason,
							" · +",
							e.freedSlots || 1,
							" Slot frei"
						]
					})]
				}), /* @__PURE__ */ (0, z.jsx)("button", {
					type: "button",
					className: "primary skill-fuse-btn",
					disabled: !!r,
					onClick: () => v(e),
					children: r === e.id ? "Fusioniert…" : "Fusionieren"
				})]
			}, e.id)) : /* @__PURE__ */ (0, z.jsx)("div", {
				className: "meta",
				children: "Noch keine passenden Skill-Paare im Pool."
			})]
		}),
		p.length ? /* @__PURE__ */ (0, z.jsxs)("div", {
			className: "skill-combo-box",
			children: [/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "skill-fusion-head",
				children: [/* @__PURE__ */ (0, z.jsx)("b", { children: "◈ Min-Max Skill-Kombinationen" }), /* @__PURE__ */ (0, z.jsx)("span", {
					className: "meta",
					children: "Gewichtet nach Qualität & Effizienz"
				})]
			}), p.slice(0, 4).map((e) => /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "skill-combo-row",
				children: [
					/* @__PURE__ */ (0, z.jsx)("b", { children: Array.isArray(e.skillNames) && e.skillNames.length ? e.skillNames.join(" + ") : e.comboKey }),
					/* @__PURE__ */ (0, z.jsxs)("span", { children: [
						e.samples,
						"× · Q ",
						Math.round((e.avgQuality ?? .5) * 100),
						"% / E ",
						Math.round((e.avgEfficiency ?? .5) * 100),
						"%"
					] }),
					/* @__PURE__ */ (0, z.jsxs)("span", {
						className: "skill-combo-weight",
						children: ["Gewicht ×", Number(e.comboWeight ?? 1).toFixed(2)]
					})
				]
			}, e.comboKey))]
		}) : null
	] });
}
function Xn({ payload: e, jobs: t, store: n }) {
	let { agent: r, history: i, progData: a } = e, o = a?.profile || null, s = o?.skillPool || null, c = a?.calibration || {}, l = o?.stats || {}, u = o?.receiptSummary || {}, d = Array.isArray(o?.history) ? o.history.slice(0, 25) : [], f = o ? o.nextThreshold !== null && o.nextThreshold !== void 0 ? Math.max(2, Math.min(100, Number(o.progressPct || 0))) : 100 : 0, p = o ? o.nextThreshold !== null && o.nextThreshold !== void 0 ? `${ve(o.xp)} / ${ve(o.nextThreshold)} XP (${o.progressPct}%)` : `${ve(o.xp)} XP (Maximalstufe)` : "", m = [
		["Rolle", r.role],
		["Owner", r.owner],
		["Status", r.state],
		["Instanz", r.id],
		["Seit", he(r.createdAt)],
		["Ruhe seit", he(r.retiredAt)],
		["Aufträge", String(r.jobs || 0)],
		["Tokens", ve(r.tokens || 0)]
	];
	return /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [
		/* @__PURE__ */ (0, z.jsx)(qn, {
			role: r.role,
			owner: r.owner,
			state: r.state
		}),
		/* @__PURE__ */ (0, z.jsx)("div", {
			className: "kv",
			children: m.map(([e, t]) => /* @__PURE__ */ (0, z.jsxs)(_.Fragment, { children: [/* @__PURE__ */ (0, z.jsx)("span", { children: e }), /* @__PURE__ */ (0, z.jsx)("span", { children: t })] }, e))
		}),
		/* @__PURE__ */ (0, z.jsx)(Yn, {
			agent: r,
			skillPool: s,
			store: n
		}),
		/* @__PURE__ */ (0, z.jsx)("h2", { children: "Progression & Erfahrung" }),
		o ? /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [
			/* @__PURE__ */ (0, z.jsxs)("div", {
				className: "kv",
				children: [
					/* @__PURE__ */ (0, z.jsx)("span", { children: "Rang" }),
					/* @__PURE__ */ (0, z.jsxs)("span", { children: [
						"Stufe ",
						o.level,
						" / 4"
					] }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: "XP" }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: p }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: "Leistungsbilanz" }),
					/* @__PURE__ */ (0, z.jsxs)("span", { children: [
						l.cleanJobs || 0,
						" sauber · ",
						l.warnJobs || 0,
						" mit Nacharbeit (-XP) · ",
						l.failedExperiences || 0,
						" Fehler"
					] }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: "Muster-Bias" }),
					/* @__PURE__ */ (0, z.jsxs)("span", { children: [
						Number(o.activeBiasScore || 0).toFixed(1),
						" (",
						(o.biases || []).filter((e) => e.streak > 0).length,
						" aktiv)"
					] }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: "Belegketten" }),
					/* @__PURE__ */ (0, z.jsxs)("span", { children: [
						u.fullChains || 0,
						" vollständig · ",
						u.pingsAnswered || 0,
						" beantwortet"
					] }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: "Delegation & Stufen" }),
					/* @__PURE__ */ (0, z.jsxs)("span", { children: [
						l.delegations || 0,
						" Delegationen · ",
						l.missionStages || 0,
						" Mission-Stufen"
					] }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: "Schwellen" }),
					/* @__PURE__ */ (0, z.jsxs)("span", { children: [
						(c.thresholds || [
							0,
							40,
							140,
							320
						]).join(" / "),
						" (",
						c.basis || "baseline",
						")"
					] })
				]
			}),
			/* @__PURE__ */ (0, z.jsx)("div", {
				className: "xp-bar",
				title: `${f}% im aktuellen Rang`,
				children: /* @__PURE__ */ (0, z.jsx)("i", { style: { width: `${f}%` } })
			}),
			/* @__PURE__ */ (0, z.jsx)("h2", { children: "Fehlermuster & Bias" }),
			Array.isArray(o.biases) && o.biases.length ? /* @__PURE__ */ (0, z.jsx)("div", {
				className: "bias-list",
				children: o.biases.map((e) => /* @__PURE__ */ (0, z.jsxs)("div", {
					className: "bias-card" + (e.streak > 0 ? " is-hot" : ""),
					children: [
						/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "bias-card-head",
							children: [/* @__PURE__ */ (0, z.jsx)("b", { children: e.patternLabel }), /* @__PURE__ */ (0, z.jsxs)("span", {
								className: "bias-score",
								children: [
									"Bias ",
									Number(e.biasScore || 0).toFixed(1),
									" · ",
									e.streak > 0 ? `Serie ×${e.streak}` : "Gemeistert"
								]
							})]
						}),
						/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "meta",
							children: [
								e.failCount || 0,
								"× Fehler (-",
								Math.abs(e.cumulativePenaltyXp || 0),
								" XP) · ",
								e.cleanAfterFail || 0,
								"× sauber gelöst (+",
								e.cumulativeBonusXp || 0,
								" Bonus-XP)"
							]
						}),
						e.lastDialogue ? /* @__PURE__ */ (0, z.jsx)("div", {
							className: "bias-directive",
							children: e.lastDialogue
						}) : null
					]
				}, e.patternKey))
			}) : /* @__PURE__ */ (0, z.jsx)("div", {
				className: "meta",
				style: { marginBottom: "12px" },
				children: "Keine aktiven Fehlermuster-Biases verzeichnet."
			}),
			/* @__PURE__ */ (0, z.jsx)("h2", { children: "Meilensteine" }),
			o.milestones?.length ? /* @__PURE__ */ (0, z.jsx)("div", {
				className: "milestone-list",
				children: o.milestones.map((e) => /* @__PURE__ */ (0, z.jsx)("span", {
					className: "milestone-pill",
					children: e.label
				}, e.id || e.label))
			}) : /* @__PURE__ */ (0, z.jsx)("div", {
				className: "meta",
				style: { marginBottom: "12px" },
				children: "Noch keine Meilensteine abgeschlossen."
			}),
			/* @__PURE__ */ (0, z.jsx)("h2", { children: "Warum hat dieser Agent XP erhalten?" }),
			/* @__PURE__ */ (0, z.jsx)("div", {
				className: "meta",
				style: { marginBottom: "6px" },
				children: "Bewertet werden nur Modellergebnisse & Arbeitsweise (+XP / Bonus-XP; -XP bei Nacharbeit/Wiederholungsfehlern). Daemon-Abbrüche & RPM-Limits bleiben 0 XP neutral."
			}),
			d.length ? /* @__PURE__ */ (0, z.jsx)("div", {
				className: "hist",
				children: d.map((e, t) => {
					let n = Number(e.xpDelta || 0);
					return /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "hist-row prog-row",
						children: [
							/* @__PURE__ */ (0, z.jsx)("b", {
								title: e.sourceKey || "",
								children: e.reason
							}),
							/* @__PURE__ */ (0, z.jsx)("span", {
								className: n > 0 ? "xp-pos" : n < 0 ? "xp-neg" : "xp-zero",
								children: n > 0 ? `+${n} XP` : n < 0 ? `${n} XP` : "0 XP · Historie"
							}),
							/* @__PURE__ */ (0, z.jsxs)("span", { children: [e.eventId ? `#${e.eventId}` : "DB", e.refId ? ` · ${String(e.refId).slice(-8)}` : ""] }),
							/* @__PURE__ */ (0, z.jsx)("span", { children: he(e.createdAt) })
						]
					}, e.sourceKey || e.id || t);
				})
			}) : /* @__PURE__ */ (0, z.jsx)("div", {
				className: "meta",
				children: "Noch keine terminalen Ereignisse verbucht."
			})
		] }) : /* @__PURE__ */ (0, z.jsx)("div", {
			className: "meta",
			style: { marginBottom: "12px" },
			children: "Noch keine Progressionsdaten erfasst."
		}),
		/* @__PURE__ */ (0, z.jsx)("h2", { children: "Übergaben" }),
		/* @__PURE__ */ (0, z.jsxs)("div", {
			className: "meta",
			style: { marginBottom: "4px" },
			children: [
				"main → ",
				r.role,
				" · letzte Aufträge"
			]
		}),
		/* @__PURE__ */ (0, z.jsx)("div", {
			className: "hist",
			children: t.filter((e) => e.agentId === r.id).slice(0, 6).map((e) => /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "hist-row",
				children: [
					/* @__PURE__ */ (0, z.jsx)("b", {
						title: e.task || "",
						children: (e.task || "").slice(0, 22) || "—"
					}),
					/* @__PURE__ */ (0, z.jsx)("span", { children: e.status || e.state }),
					/* @__PURE__ */ (0, z.jsxs)("span", { children: [ve(e.tokens || 0), " tok"] }),
					/* @__PURE__ */ (0, z.jsxs)("span", { children: [
						Math.round((e.contextWindow || 0) / 1024),
						"k · ",
						Math.round((e.contextBytes || 0) / 1024),
						"k ctx"
					] })
				]
			}, e.id))
		}),
		/* @__PURE__ */ (0, z.jsx)("h2", { children: "Owner-History" }),
		/* @__PURE__ */ (0, z.jsx)("div", {
			className: "hist",
			children: i.map((e) => /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "hist-row",
				children: [
					/* @__PURE__ */ (0, z.jsx)("b", { children: e.owner }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: he(e.createdAt) }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: e.retiredAt ? `bis ${he(e.retiredAt)}` : "aktiv" }),
					/* @__PURE__ */ (0, z.jsxs)("span", { children: [e.jobs || 0, " jobs"] })
				]
			}, e.id))
		}),
		/* @__PURE__ */ (0, z.jsx)("h2", { children: "Instanz" }),
		/* @__PURE__ */ (0, z.jsx)("pre", { children: r.id })
	] });
}
function Zn({ store: e, thread: t }) {
	let [n, r] = (0, _.useState)(""), [i, a] = (0, _.useState)(!1), o = async () => {
		let i = n.trim();
		if (i) try {
			await e.replyThread(t.id, i), r("");
		} catch (t) {
			e.showToast("Fehler: " + t.message);
		}
	}, s = async () => {
		if (e?.closeThread && !i) {
			a(!0);
			try {
				await e.closeThread(t.id);
			} catch (t) {
				e.showToast("Fehler: " + t.message);
			} finally {
				a(!1);
			}
		}
	}, c = pe(t.author) && pe(t.author) !== t.author ? `${pe(t.author)} (${t.author})` : t.author || "main", l = Object.entries(t.receipts || {});
	return /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [
		/* @__PURE__ */ (0, z.jsxs)("div", {
			className: "dossier-thread-head",
			children: [
				/* @__PURE__ */ (0, z.jsx)(nn, {
					role: t.author,
					size: 36
				}),
				/* @__PURE__ */ (0, z.jsxs)("div", {
					className: "dossier-thread-meta",
					children: [/* @__PURE__ */ (0, z.jsx)("h2", { children: t.title }), /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "meta",
						children: [
							c,
							" · ",
							he(t.createdAt),
							" ·",
							" ",
							/* @__PURE__ */ (0, z.jsx)("span", {
								className: `thread-tag ${t.status === "closed" ? "ergebnis" : "frage"}`,
								children: t.status === "closed" ? "ergebnis" : "offen"
							})
						]
					})]
				}),
				t.status !== "closed" && e?.closeThread ? /* @__PURE__ */ (0, z.jsx)("button", {
					type: "button",
					className: "ghost",
					disabled: i,
					onClick: s,
					children: i ? "schließt…" : "als Ergebnis schließen"
				}) : null
			]
		}),
		/* @__PURE__ */ (0, z.jsx)("div", {
			className: "dossier-thread-comments",
			children: (t.comments || []).length ? (t.comments || []).map((e, t) => /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "comment dossier-comment-card",
				children: [/* @__PURE__ */ (0, z.jsx)(nn, {
					role: e.author,
					size: 22
				}), /* @__PURE__ */ (0, z.jsxs)("div", {
					className: "txt",
					children: [/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "dossier-comment-head",
						children: [/* @__PURE__ */ (0, z.jsx)("b", { children: pe(e.author) || e.author }), e.createdAt ? /* @__PURE__ */ (0, z.jsx)("span", {
							className: "meta",
							children: he(e.createdAt)
						}) : null]
					}), /* @__PURE__ */ (0, z.jsx)("div", { children: e.body })]
				})]
			}, e.id || t)) : /* @__PURE__ */ (0, z.jsx)("div", {
				className: "meta",
				children: "Noch keine Antworten in diesem Thread."
			})
		}),
		l.length ? /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [/* @__PURE__ */ (0, z.jsx)("h2", {
			style: { marginTop: "14px" },
			children: "Zustellung & Belege"
		}), /* @__PURE__ */ (0, z.jsx)("div", {
			className: "hist",
			children: l.map(([e, t]) => /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "hist-row",
				children: [
					/* @__PURE__ */ (0, z.jsx)("b", { children: pe(e) || e }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: t.fetchedAt ? "abgerufen" : "zugestellt" }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: t.seenAt ? "gelesen" : "—" }),
					/* @__PURE__ */ (0, z.jsx)("span", { children: t.answeredAt ? "geantwortet" : "—" })
				]
			}, e))
		})] }) : null,
		/* @__PURE__ */ (0, z.jsx)("h2", {
			style: { marginTop: "14px" },
			children: "Antwort als Leitstand"
		}),
		/* @__PURE__ */ (0, z.jsx)("textarea", {
			id: "reply",
			rows: 4,
			placeholder: "Antwort schreiben (Strg+Enter zum Senden)",
			style: { width: "100%" },
			value: n,
			onChange: (e) => r(e.target.value),
			onKeyDown: (e) => {
				(e.ctrlKey || e.metaKey) && e.key === "Enter" && (e.preventDefault(), o());
			}
		}),
		/* @__PURE__ */ (0, z.jsx)("div", {
			style: {
				marginTop: "8px",
				display: "flex",
				gap: "8px",
				alignItems: "center"
			},
			children: /* @__PURE__ */ (0, z.jsx)("button", {
				className: "primary",
				id: "reply-send",
				type: "button",
				onClick: o,
				children: "senden"
			})
		})
	] });
}
function Qn({ store: e, stageBridge: t }) {
	let n = C(e, (e) => e.perfSnap) || t?.getPerfSnap?.() || {}, r = t?.getLayerTelemetry?.() || {}, i = {
		...n,
		...r
	}, a = i.hw || {}, o = {
		full: "Voll (volle Effekte)",
		spar: "Spar (reduzierte Dichte)",
		not: "Not (minimal / Ereignisimpuls)",
		"reduced-motion": "Reduced-Motion (statisch)"
	}[i.tier] || i.tier || "full", s = i.webglActive ? `aktiv${i.gpuMs !== null && i.gpuMs !== void 0 ? ` · ${i.gpuMs} ms` : ""}` : `Fallback SVG/CSS${i.webglFallbackReason ? ` (${i.webglFallbackReason})` : ""}`, c = i.canvasActive ? `aktiv · ${i.canvasParticles || 0} Partikel` : "Fallback SVG-Kanten";
	return /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [
		/* @__PURE__ */ (0, z.jsxs)("div", {
			className: "kv",
			children: [
				/* @__PURE__ */ (0, z.jsx)("span", { children: "Aktives Profil" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: o }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: "Modus" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: i.mode || "auto" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: "FPS" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: i.fps !== null && i.fps !== void 0 ? String(i.fps) : "wird gemessen / n/a" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: "CPU / RAM" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: `${a.cores || "?"} Kerne · ${a.memoryGb ? `${a.memoryGb} GB` : "RAM n/a"}` }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: "Long Tasks" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: `${i.longTasks || 0} (${i.longTaskMs || 0} ms)` }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: "JS-Heap" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: i.heapUsedMb !== null && i.heapUsedMb !== void 0 ? `${i.heapUsedMb} MB` : "n/a" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: "L1 WebGL" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: s }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: "L2 Canvas" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: c }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: "L3 SVG Diff" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: `${i.l3DomReused || 0} wiederverwendet · ${i.l3DomRecreated || 0} aktualisiert` }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: "Reduced-Motion" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: a.reducedMotion ? "aktiv" : "aus" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: "Sichtbarkeit" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: i.hidden ? "pausiert (Tab verborgen)" : "sichtbar" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: "Aktive Effekte" }),
				/* @__PURE__ */ (0, z.jsx)("span", { children: `${i.activeFx || 0} aktiv · ${i.droppedFx || 0} uebersprungen` })
			]
		}),
		/* @__PURE__ */ (0, z.jsx)("h2", { children: "Profilsteuerung" }),
		/* @__PURE__ */ (0, z.jsx)("div", {
			className: "cfgbox",
			children: /* @__PURE__ */ (0, z.jsx)("div", {
				className: "cfgrow",
				children: [
					"auto",
					"full",
					"spar",
					"not"
				].map((e) => /* @__PURE__ */ (0, z.jsx)("button", {
					className: (i.mode === e ? "primary" : "ghost") + " perf-mode",
					"data-mode": e,
					type: "button",
					onClick: () => t?.setPerfMode?.(e),
					children: e
				}, e))
			})
		})
	] });
}
function $n({ store: e, status: t }) {
	let n = Array.isArray(t?.jobs) ? t.jobs : [], r = new Map(n.map((e) => [e.id, e])), i = yt(n), a = (e) => {
		if (e.error) return String(e.error);
		if (e.state === "waiting") {
			let t = e.parentId ? r.get(e.parentId) : null;
			return t ? `wartet auf Kind-Auftraege (${t.role})` : "wartet auf Kind-Auftraege";
		}
		return e.cancelRequested ? "Abbruch angefordert" : e.exit !== null && e.exit !== void 0 && Number(e.exit) !== 0 ? `Exit ${e.exit}` : "—";
	};
	return /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [/* @__PURE__ */ (0, z.jsxs)("div", {
		className: "kv",
		children: [/* @__PURE__ */ (0, z.jsx)("span", { children: "Phasen" }), /* @__PURE__ */ (0, z.jsx)("span", { children: `eingereiht ${i.queued} · läuft ${i.running} · wartet ${i.waiting} · prüfung ${i.verifying} · fertig ${i.terminal}` })]
	}), n.length ? /* @__PURE__ */ (0, z.jsx)("div", {
		className: "jobtable-wrap",
		children: /* @__PURE__ */ (0, z.jsxs)("table", {
			className: "jobtable",
			children: [/* @__PURE__ */ (0, z.jsx)("thead", { children: /* @__PURE__ */ (0, z.jsxs)("tr", { children: [
				/* @__PURE__ */ (0, z.jsx)("th", { children: "Rolle / ID" }),
				/* @__PURE__ */ (0, z.jsx)("th", { children: "Phase" }),
				/* @__PURE__ */ (0, z.jsx)("th", { children: "Delegation" }),
				/* @__PURE__ */ (0, z.jsx)("th", { children: "Wartegrund" }),
				/* @__PURE__ */ (0, z.jsx)("th", { children: "Dauer" }),
				/* @__PURE__ */ (0, z.jsx)("th", { children: "Tokens" })
			] }) }), /* @__PURE__ */ (0, z.jsx)("tbody", { children: n.map((t) => {
				let n = vt(t), i = t.parentId ? r.get(t.parentId) : null, o = t.parentId ? i ? `${i.role} (${String(t.parentId).slice(-6)})` : String(t.parentId).slice(-6) : "—", s = Number(t.tokens || 0), c = Number(t.completion || 0);
				return /* @__PURE__ */ (0, z.jsxs)("tr", {
					"data-job": t.id,
					style: { cursor: "pointer" },
					onClick: () => e.openJobDossier(t.id),
					children: [
						/* @__PURE__ */ (0, z.jsx)("td", { children: /* @__PURE__ */ (0, z.jsxs)("span", {
							className: "who",
							children: [/* @__PURE__ */ (0, z.jsx)(nn, {
								role: t.role,
								size: 18
							}), /* @__PURE__ */ (0, z.jsxs)("span", { children: [
								/* @__PURE__ */ (0, z.jsx)("b", { children: t.role }),
								/* @__PURE__ */ (0, z.jsx)("br", {}),
								/* @__PURE__ */ (0, z.jsx)("span", {
									className: "meta",
									children: String(t.id).slice(-10)
								})
							] })]
						}) }),
						/* @__PURE__ */ (0, z.jsx)("td", { children: /* @__PURE__ */ (0, z.jsx)("span", {
							className: `badge ${n.outcome}`,
							children: n.label
						}) }),
						/* @__PURE__ */ (0, z.jsx)("td", {
							className: "meta",
							children: o
						}),
						/* @__PURE__ */ (0, z.jsx)("td", {
							className: "meta",
							children: a(t)
						}),
						/* @__PURE__ */ (0, z.jsx)("td", {
							className: "meta",
							children: R(t)
						}),
						/* @__PURE__ */ (0, z.jsxs)("td", {
							className: "meta",
							children: [
								ve(s + c),
								" (",
								ve(s),
								"/",
								ve(c),
								")"
							]
						})
					]
				}, t.id);
			}) })]
		})
	}) : /* @__PURE__ */ (0, z.jsx)("div", {
		className: "meta",
		children: "Keine Vorgänge erfasst."
	})] });
}
function er({ store: e, stageBridge: t }) {
	let n = C(e, e.selectors.drawer), r = C(e, (e) => e.status?.jobs || []), i = C(e, (e) => e.status), a = (0, _.useRef)(null), o = (0, _.useRef)(null), s = (0, _.useRef)(null), c = (0, _.useRef)(null), l = (0, _.useRef)(!1);
	return (0, _.useEffect)(() => {
		if (n.open && n.kind === "config") {
			let e = new AbortController();
			return Wn(n.payload?.focusProvider || null, { signal: e.signal }), () => {
				e.abort(), o.current && (o.current.innerHTML = "");
			};
		}
	}, [
		n.open,
		n.kind,
		n.payload
	]), (0, _.useEffect)(() => {
		let e = l.current;
		if (!e && n.open) {
			let e = n.returnToId ? document.getElementById(n.returnToId) : null, t = document.activeElement, r = e || (t && t !== document.body && !a.current?.contains(t) ? t : null);
			c.current = r && typeof r.focus == "function" ? r : null, t && !a.current?.contains(t) && s.current?.focus?.();
		} else if (e && !n.open) {
			let e = c.current && document.contains(c.current) ? c.current : n.returnToId ? document.getElementById(n.returnToId) : null;
			c.current = null, e && typeof e.focus == "function" && e.focus();
		}
		l.current = n.open;
	}, [n.open, n.returnToId]), /* @__PURE__ */ (0, z.jsxs)("aside", {
		ref: a,
		className: "drawer" + (n.open ? " open" : ""),
		id: "drawer",
		"data-kind": n.open && n.kind || void 0,
		"aria-hidden": n.open ? "false" : "true",
		"aria-label": "Akte",
		children: [/* @__PURE__ */ (0, z.jsxs)("header", { children: [/* @__PURE__ */ (0, z.jsx)("h2", {
			id: "drawer-title",
			children: n.title || "Akte"
		}), /* @__PURE__ */ (0, z.jsx)("button", {
			ref: s,
			className: "ghost",
			id: "drawer-close",
			type: "button",
			onClick: () => {
				document.activeElement && a.current?.contains(document.activeElement) && document.activeElement.blur(), e.closeDrawer();
			},
			children: "esc"
		})] }), /* @__PURE__ */ (0, z.jsxs)("div", {
			className: "body",
			id: "drawer-body",
			ref: o,
			children: [
				n.open && n.kind === "job" && n.payload ? /* @__PURE__ */ (0, z.jsx)(Jn, {
					job: n.payload,
					store: e
				}) : null,
				n.open && n.kind === "agent" && n.payload ? /* @__PURE__ */ (0, z.jsx)(Xn, {
					payload: n.payload,
					jobs: r,
					store: e
				}) : null,
				n.open && n.kind === "thread" && n.payload ? /* @__PURE__ */ (0, z.jsx)(Zn, {
					store: e,
					thread: n.payload
				}) : null,
				n.open && n.kind === "history" && Array.isArray(n.payload) ? n.payload.length ? /* @__PURE__ */ (0, z.jsx)("div", {
					className: "hist",
					children: n.payload.map((t) => /* @__PURE__ */ (0, z.jsxs)("div", {
						className: "hist-row",
						"data-retired": t.id,
						role: "button",
						tabIndex: 0,
						style: { cursor: "pointer" },
						onClick: () => e.openAgentDossier(t.id),
						onKeyDown: (n) => {
							(n.key === "Enter" || n.key === " ") && (n.preventDefault(), e.openAgentDossier(t.id));
						},
						children: [
							/* @__PURE__ */ (0, z.jsx)("b", { children: t.role }),
							/* @__PURE__ */ (0, z.jsx)("span", { children: t.owner }),
							/* @__PURE__ */ (0, z.jsxs)("span", { children: [
								he(t.createdAt),
								" – ",
								he(t.retiredAt)
							] }),
							/* @__PURE__ */ (0, z.jsxs)("span", { children: [t.jobs || 0, " jobs"] })
						]
					}, t.id))
				}) : /* @__PURE__ */ (0, z.jsx)("div", {
					className: "meta",
					children: "Noch kein Agent im Ruhestand."
				}) : null,
				n.open && n.kind === "perf" ? /* @__PURE__ */ (0, z.jsx)(Qn, {
					store: e,
					stageBridge: t
				}) : null,
				n.open && n.kind === "github" ? /* @__PURE__ */ (0, z.jsx)(Gn, { store: e }) : null,
				n.open && n.kind === "jobtable" ? /* @__PURE__ */ (0, z.jsx)($n, {
					store: e,
					status: i
				}) : null
			]
		})]
	});
}
Object.freeze({
	mode: "manual",
	tone: "sachlich",
	remote: "origin",
	base: "main",
	identityName: "VANNON091118",
	identityEmail: "vannon.fs1993@gmail.com",
	cleanupTmp: !0
});
function tr(e) {
	return {
		ready: "Freigabe wartet",
		awaiting_release: "Loops fertig · Push wartet",
		awaiting_pr: "Push erledigt · PR wartet",
		running: "Git laeuft",
		complete: "abgeschlossen",
		blocked: "blockiert",
		failed: "fehlgeschlagen"
	}[e] || e;
}
// factory/web/ReleaseModal.jsx
function nr({ store: e }) {
	let t = C(e, e.selectors.release), n = (0, _.useRef)(null), r = (0, _.useRef)(null), i = (0, _.useRef)(!1), [a, o] = (0, _.useState)(""), s = t.current;
	(0, _.useEffect)(() => {
		s && o(s.commitMessage || s.evidence || "");
	}, [
		s?.id,
		s?.commitMessage,
		s?.evidence
	]), (0, _.useEffect)(() => {
		let e = i.current;
		if (!e && t.open) {
			let e = t.returnToId ? document.getElementById(t.returnToId) : document.activeElement;
			r.current = e && e !== document.body && typeof e.focus == "function" ? e : null, t.returnToId && n.current?.focus?.();
		} else if (e && !t.open) {
			let e = r.current && document.contains(r.current) ? r.current : document.getElementById("release-open");
			r.current = null, e && typeof e.focus == "function" ? e.focus() : document.activeElement?.blur?.();
		}
		i.current = t.open;
	}, [t.open, t.returnToId]);
	let c = !!(s?.branch && s?.base && s.branch !== s.base), l = s ? [
		`${s.scopeType}:${s.scopeId}`,
		s.sessionId ? `session ${s.sessionId}` : "",
		s.mode === "autonomous" ? "autonom" : "manuell",
		s.branch ? `branch ${s.branch}` : "",
		s.remote ? `remote ${s.remote}` : "",
		`${s.jobCount} Schritte`,
		`${s.fileCount} Dateien`
	].filter(Boolean).join(" · ") : "—", u = async (n) => {
		if (t.busy || !s) return;
		if (n === "close") {
			e.closeReleaseModal();
			return;
		}
		if (n === "refresh") {
			await e.prepareRelease();
			return;
		}
		let r = (s.operations || []).some((e) => e.action === "push" && e.status === "ok"), i = n === "retry" ? s.prUrl ? ["merge"] : r ? ["pr"] : ["commit", "push"] : n === "push" ? ["commit", "push"] : n === "pr" ? s.state === "awaiting_pr" ? ["pr"] : [
			"commit",
			"push",
			"pr"
		] : s.state === "awaiting_pr" ? ["pr", "merge"] : [
			"commit",
			"push",
			"pr",
			"merge"
		];
		await e.approveRelease(i, a);
	};
	return /* @__PURE__ */ (0, z.jsx)("div", {
		className: "release-overlay" + (t.open ? " open" : ""),
		id: "release-modal",
		"aria-hidden": t.open ? "false" : "true",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "release-title",
		onClick: (t) => {
			t.target.id === "release-modal" && e.closeReleaseModal();
		},
		children: /* @__PURE__ */ (0, z.jsxs)("div", {
			className: "release-window",
			children: [/* @__PURE__ */ (0, z.jsxs)("header", { children: [/* @__PURE__ */ (0, z.jsxs)("div", { children: [/* @__PURE__ */ (0, z.jsx)("span", {
				className: "label",
				children: "Release-Gate"
			}), /* @__PURE__ */ (0, z.jsx)("h2", {
				id: "release-title",
				children: s ? `Freigabe · ${tr(s.state)}` : "Freigabe"
			})] }), /* @__PURE__ */ (0, z.jsx)("button", {
				ref: n,
				className: "ghost",
				type: "button",
				id: "release-close",
				onClick: () => e.closeReleaseModal(),
				children: "später"
			})] }), /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "release-body",
				children: [
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "release-queue",
						id: "release-queue",
						children: t.queueError ? /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "meta",
							children: [
								"Freigaben nicht lesbar — Stand unbekannt (",
								t.queueError,
								"). Neuer Versuch beim naechsten Poll."
							]
						}) : t.queue.map((t) => /* @__PURE__ */ (0, z.jsx)("button", {
							type: "button",
							"data-release-id": t.id,
							className: s?.id === t.id ? "active" : void 0,
							onClick: () => e.openReleaseById(t.id, { returnToId: "release-open" }),
							children: `${t.scopeType || "?"} · ${tr(t.state)} · ${String(t.evidence || t.id).slice(0, 52)}`
						}, t.id))
					}),
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "release-meta",
						id: "release-meta",
						children: l
					}),
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "release-evidence",
						id: "release-evidence",
						children: s?.evidence || "Keine Destill-Evidenz."
					}),
					/* @__PURE__ */ (0, z.jsxs)("div", {
						className: "release-controls",
						children: [/* @__PURE__ */ (0, z.jsxs)("label", {
							className: "label",
							children: ["Ton", /* @__PURE__ */ (0, z.jsxs)("select", {
								id: "release-tone",
								"aria-label": "Destill-Ton",
								value: s?.tone || "sachlich",
								onChange: (t) => e.setReleaseTone(t.target.value).catch((t) => e.showToast("Ton nicht gespeichert: " + t.message)),
								children: [
									/* @__PURE__ */ (0, z.jsx)("option", {
										value: "sachlich",
										children: "sachlich"
									}),
									/* @__PURE__ */ (0, z.jsx)("option", {
										value: "knapp",
										children: "knapp"
									}),
									/* @__PURE__ */ (0, z.jsx)("option", {
										value: "sarkastisch",
										children: "sarkastisch"
									})
								]
							})]
						}), /* @__PURE__ */ (0, z.jsxs)("label", {
							className: "label",
							children: ["Modus", /* @__PURE__ */ (0, z.jsxs)("select", {
								id: "release-mode",
								"aria-label": "Release-Modus",
								value: t.config?.mode ?? "",
								onChange: (t) => e.setReleaseMode(t.target.value).catch((t) => e.showToast("Modus nicht gespeichert: " + t.message)),
								children: [
									t.config?.mode === "" ? /* @__PURE__ */ (0, z.jsx)("option", {
										value: "",
										children: "Modus unbekannt (nicht lesbar)"
									}) : null,
									/* @__PURE__ */ (0, z.jsx)("option", {
										value: "manual",
										children: "manuell"
									}),
									/* @__PURE__ */ (0, z.jsx)("option", {
										value: "autonomous",
										children: "autonom (Push, PR bleibt Pflicht)"
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "release-diffstat",
						id: "release-diffstat",
						children: s ? `${s.diffStat || "Keine Diffstatistik"}${s.diffTruncated ? " · Diff gekuerzt: Commit blockiert, bitte Aenderungen aufteilen" : ""}${s.error ? ` · ${s.error}` : ""}` : "—"
					}),
					/* @__PURE__ */ (0, z.jsx)("pre", {
						className: "release-diff",
						id: "release-diff",
						children: s ? s.diff || "(kein Diff — Arbeitsbaum sauber oder bereits gepusht)" : "Diff wird geladen…"
					}),
					/* @__PURE__ */ (0, z.jsx)("label", {
						className: "release-commit-label",
						htmlFor: "release-commit",
						children: "Commit-Nachricht (nur bei ungepushtem Arbeitsstand)"
					}),
					/* @__PURE__ */ (0, z.jsx)("input", {
						id: "release-commit",
						maxLength: 180,
						placeholder: "Eine Zeile; der Body wird aus Evidenz und Diff erzeugt",
						value: a,
						onChange: (e) => o(e.target.value)
					}),
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "release-status" + (t.statusBad ? " bad" : ""),
						id: "release-status",
						role: "status",
						children: t.status
					}),
					/* @__PURE__ */ (0, z.jsx)("div", {
						className: "release-actions",
						id: "release-actions",
						children: s?.state === "ready" ? /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [
							/* @__PURE__ */ (0, z.jsx)("button", {
								className: "primary",
								type: "button",
								disabled: t.busy,
								"data-rel-action": "push",
								onClick: () => u("push"),
								children: "Push"
							}),
							/* @__PURE__ */ (0, z.jsx)("button", {
								type: "button",
								disabled: t.busy || !c,
								title: c ? void 0 : `Arbeitsbranch fehlt: PR braucht einen Branch ungleich ${s.base || "main"}`,
								"data-rel-action": "pr",
								onClick: () => u("pr"),
								children: "Push + PR"
							}),
							/* @__PURE__ */ (0, z.jsx)("button", {
								type: "button",
								disabled: t.busy || !c,
								"data-rel-action": "merge",
								onClick: () => u("merge"),
								children: "Push + PR + Merge"
							})
						] }) : s?.state === "awaiting_pr" ? /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [/* @__PURE__ */ (0, z.jsx)("button", {
							className: "primary",
							type: "button",
							disabled: t.busy,
							"data-rel-action": "pr",
							onClick: () => u("pr"),
							children: "PR erstellen · abschließen"
						}), /* @__PURE__ */ (0, z.jsx)("button", {
							type: "button",
							disabled: t.busy,
							"data-rel-action": "merge",
							onClick: () => u("merge"),
							children: "PR + Merge"
						})] }) : s?.state === "blocked" || s?.state === "failed" ? /* @__PURE__ */ (0, z.jsxs)(z.Fragment, { children: [
							/* @__PURE__ */ (0, z.jsx)("button", {
								className: "primary",
								type: "button",
								disabled: t.busy,
								"data-rel-action": "refresh",
								onClick: () => u("refresh"),
								children: "Stand neu einlesen"
							}),
							/* @__PURE__ */ (0, z.jsx)("button", {
								type: "button",
								disabled: t.busy,
								"data-rel-action": "retry",
								onClick: () => u("retry"),
								children: "Erneut versuchen"
							}),
							/* @__PURE__ */ (0, z.jsx)("button", {
								type: "button",
								"data-rel-action": "close",
								onClick: () => u("close"),
								children: "schließen"
							})
						] }) : /* @__PURE__ */ (0, z.jsx)("button", {
							type: "button",
							"data-rel-action": "close",
							onClick: () => u("close"),
							children: "schließen"
						})
					})
				]
			})]
		})
	});
}
// factory/web/LevelPopup.jsx
var rr = 4600;
function ir({ store: e }) {
	let t = C(e, (e) => e.progression), n = (0, _.useRef)(/* @__PURE__ */ new Map()), r = (0, _.useRef)(/* @__PURE__ */ new Set()), [i, a] = (0, _.useState)([]);
	return (0, _.useEffect)(() => {
		let { levels: e, raised: i } = Wt(n.current, t);
		if (n.current = e, !i.length) return;
		let o = i.map((e) => ({
			...e,
			id: e.role + ":" + e.level + ":" + Date.now()
		}));
		a((e) => [...e, ...o].slice(-5));
		for (let e of o) {
			let t = setTimeout(() => {
				r.current.delete(t), a((t) => t.filter((t) => t.id !== e.id));
			}, rr);
			r.current.add(t);
		}
	}, [t]), (0, _.useEffect)(() => () => {
		for (let e of r.current) clearTimeout(e);
		r.current.clear();
	}, []), /* @__PURE__ */ (0, z.jsx)("div", {
		className: "l4-level-popups",
		"aria-live": "polite",
		children: i.map((e) => {
			let t = ot(e.role);
			return /* @__PURE__ */ (0, z.jsxs)("div", {
				className: "l4-level-popup",
				children: [/* @__PURE__ */ (0, z.jsx)("span", {
					className: "l4-lp-glyph",
					"aria-hidden": "true",
					children: t?.glyph || "◆"
				}), /* @__PURE__ */ (0, z.jsxs)("span", {
					className: "l4-lp-copy",
					children: [/* @__PURE__ */ (0, z.jsx)("b", { children: t?.name || e.role }), /* @__PURE__ */ (0, z.jsxs)("span", { children: ["Level ", e.level] })]
				})]
			}, e.id);
		})
	});
}
// factory/web/GuildLevelPopup.jsx
var ar = 4600;
function or({ store: e }) {
	let t = C(e, (e) => e.guild?.team || []), n = (0, _.useRef)(/* @__PURE__ */ new Map()), r = (0, _.useRef)(!1), i = (0, _.useRef)(/* @__PURE__ */ new Set()), [a, o] = (0, _.useState)([]);
	return (0, _.useEffect)(() => {
		if (!t.length) return;
		let e = [], a = /* @__PURE__ */ new Map();
		for (let i of t) {
			let t = Number(i.level) || 1;
			a.set(i.key, t);
			let o = n.current.get(i.key);
			r.current && o !== void 0 && t > o && e.push({
				...i,
				level: t
			});
		}
		if (n.current = a, !r.current) {
			r.current = !0;
			return;
		}
		if (!e.length) return;
		let s = e.map((e) => ({
			...e,
			popupId: `${e.id}:${e.level}:${Date.now()}`
		}));
		o((e) => [...e, ...s].slice(-5));
		for (let e of s) {
			let t = setTimeout(() => {
				i.current.delete(t), o((t) => t.filter((t) => t.popupId !== e.popupId));
			}, ar);
			i.current.add(t);
		}
	}, [t]), (0, _.useEffect)(() => () => {
		for (let e of i.current) clearTimeout(e);
		i.current.clear();
	}, []), /* @__PURE__ */ (0, z.jsx)("div", {
		className: "l4-level-popups",
		"aria-live": "polite",
		children: a.map((e) => /* @__PURE__ */ (0, z.jsx)("div", {
			className: "l4-level-popup is-guild",
			children: /* @__PURE__ */ (0, z.jsxs)("span", {
				className: "l4-lp-copy",
				children: [/* @__PURE__ */ (0, z.jsx)("b", { children: e.name }), /* @__PURE__ */ (0, z.jsxs)("span", { children: [
					"Level ",
					e.level,
					" · ",
					e.roleLabel || e.role
				] })]
			})
		}, e.popupId))
	});
}
// factory/web/App.jsx
function sr({ store: e }) {
	let t = C(e, e.selectors.toast);
	return /* @__PURE__ */ (0, z.jsx)("div", {
		className: "toast" + (t.visible ? " show" : ""),
		id: "toast",
		role: "status",
		"aria-live": "polite",
		children: t.message
	});
}
function cr({ store: e, stageBridge: t }) {
	let { activeRailTab: n, activeMonitorTab: r } = C(e, e.selectors.layout), i = C(e, (e) => ({
		openPings: e.status?.board?.pings || 0,
		jobsTotal: (e.status?.jobs || []).length,
		liveCount: (e.status?.runningJobs || []).length
	})), a = (0, _.useCallback)((e) => {
		let t = e || document.querySelector(".dock"), n = document.documentElement;
		if (!t || !n?.style?.setProperty) return;
		let r = t.getBoundingClientRect ? t.getBoundingClientRect() : null, i = Math.round(Number(t.offsetHeight) || Number(r?.height) || 0);
		i > 0 && n.style.setProperty("--dock-h", `${i}px`);
	}, []);
	return (0, _.useEffect)(() => {
		let t = (t) => {
			t.target.matches?.("input, textarea, select") || t.target?.isContentEditable ? t.key === "Escape" && !e.closeReleaseModal() && t.target.blur() : t.metaKey || t.ctrlKey || t.altKey || (t.key === "/" ? (t.preventDefault(), document.getElementById("task")?.focus()) : t.key === "c" ? (t.preventDefault(), e.setRailTab("chat"), requestAnimationFrame(() => document.getElementById("orch-chat-input")?.focus())) : t.key === "Escape" ? (e.closeDrawer(), e.closeReleaseModal()) : t.key === "r" ? e.refreshAll().catch(() => {}) : t.key === "p" ? document.getElementById("pause")?.click() : t.key === "1" ? (e.setStageView?.("swarm"), requestAnimationFrame(() => document.getElementById("p-net")?.scrollIntoView({ block: "start" }))) : t.key === "2" ? (e.setMonitorTab("ledger"), requestAnimationFrame(() => document.getElementById("p-ledger")?.scrollIntoView({ block: "start" }))) : t.key === "3" ? (e.setRailTab("mission"), requestAnimationFrame(() => document.getElementById("p-board")?.scrollIntoView({ block: "start" }))) : t.key === "4" ? (e.setMonitorTab("trace"), requestAnimationFrame(() => document.getElementById("p-trace")?.scrollIntoView({ block: "start" }))) : t.key === "5" && (e.setMonitorTab("routes"), requestAnimationFrame(() => document.getElementById("p-routes")?.scrollIntoView({ block: "start" }))));
		}, n = () => a();
		return document.addEventListener("keydown", t), window.addEventListener("resize", n), a(), () => {
			document.removeEventListener("keydown", t), window.removeEventListener("resize", n);
		};
	}, [e, a]), /* @__PURE__ */ (0, z.jsxs)("div", {
		id: "l4-root",
		children: [
			/* @__PURE__ */ (0, z.jsx)("a", {
				className: "skip",
				href: "#p-net",
				children: "zum Schwarm springen"
			}),
			/* @__PURE__ */ (0, z.jsx)(Ne, { store: e }),
			/* @__PURE__ */ (0, z.jsxs)("main", { children: [
				/* @__PURE__ */ (0, z.jsx)(Ye, { store: e }),
				/* @__PURE__ */ (0, z.jsx)(tn, {
					store: e,
					stageBridge: t
				}),
				/* @__PURE__ */ (0, z.jsxs)("div", {
					className: "workspace-rail",
					"aria-label": "Arbeitsbereich",
					children: [
						/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "rail-nav",
							role: "tablist",
							"aria-label": "Ansichten",
							children: [
								/* @__PURE__ */ (0, z.jsx)("button", {
									type: "button",
									role: "tab",
									"aria-selected": n === "chat",
									className: "rail-tab" + (n === "chat" ? " on" : ""),
									onClick: () => e.setRailTab("chat"),
									children: "Büro"
								}),
								/* @__PURE__ */ (0, z.jsxs)("button", {
									type: "button",
									role: "tab",
									"aria-selected": n === "mission",
									className: "rail-tab" + (n === "mission" ? " on" : ""),
									onClick: () => e.setRailTab("mission"),
									children: ["Forum", i.openPings ? ` · ${i.openPings}` : ""]
								}),
								/* @__PURE__ */ (0, z.jsxs)("button", {
									type: "button",
									role: "tab",
									"aria-selected": n === "monitor",
									className: "rail-tab" + (n === "monitor" ? " on" : ""),
									onClick: () => e.setRailTab("monitor"),
									children: ["Verlauf", i.liveCount ? ` · ${i.liveCount}` : i.jobsTotal ? ` · ${i.jobsTotal}` : ""]
								})
							]
						}),
						n === "monitor" ? /* @__PURE__ */ (0, z.jsxs)("div", {
							className: "monitor-subnav",
							role: "tablist",
							"aria-label": "Monitor-Unteransichten",
							children: [
								/* @__PURE__ */ (0, z.jsx)("button", {
									type: "button",
									className: "monitor-subtab" + (r === "ledger" ? " on" : ""),
									onClick: () => e.setMonitorTab("ledger"),
									children: "Vorgänge"
								}),
								/* @__PURE__ */ (0, z.jsx)("button", {
									type: "button",
									className: "monitor-subtab" + (r === "trace" ? " on" : ""),
									onClick: () => e.setMonitorTab("trace"),
									children: "Strom"
								}),
								/* @__PURE__ */ (0, z.jsx)("button", {
									type: "button",
									className: "monitor-subtab" + (r === "routes" ? " on" : ""),
									onClick: () => e.setMonitorTab("routes"),
									children: "Schlüssel"
								}),
								/* @__PURE__ */ (0, z.jsx)("button", {
									type: "button",
									className: "monitor-subtab" + (r === "sessions" ? " on" : ""),
									onClick: () => e.setMonitorTab("sessions"),
									children: "Sessions"
								})
							]
						}) : null,
						/* @__PURE__ */ (0, z.jsx)("div", {
							className: "rail-pane rail-pane-full" + (n === "chat" ? "" : " is-hidden"),
							children: /* @__PURE__ */ (0, z.jsx)(on, { store: e })
						}),
						/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "rail-pane rail-split" + (n === "mission" ? "" : " is-hidden"),
							children: [/* @__PURE__ */ (0, z.jsx)(gn, { store: e }), /* @__PURE__ */ (0, z.jsx)(yn, { store: e })]
						}),
						/* @__PURE__ */ (0, z.jsxs)("div", {
							className: "rail-pane rail-pane-full" + (n === "monitor" ? "" : " is-hidden"),
							children: [
								/* @__PURE__ */ (0, z.jsx)("div", {
									className: "monitor-pane" + (r === "ledger" ? "" : " is-hidden"),
									children: /* @__PURE__ */ (0, z.jsx)(_n, { store: e })
								}),
								/* @__PURE__ */ (0, z.jsx)("div", {
									className: "monitor-pane" + (r === "trace" ? "" : " is-hidden"),
									children: /* @__PURE__ */ (0, z.jsx)(Sn, {
										store: e,
										stageBridge: t
									})
								}),
								/* @__PURE__ */ (0, z.jsx)("div", {
									className: "monitor-pane" + (r === "routes" ? "" : " is-hidden"),
									children: /* @__PURE__ */ (0, z.jsx)(Tn, { store: e })
								}),
								/* @__PURE__ */ (0, z.jsx)("div", {
									className: "monitor-pane" + (r === "sessions" ? "" : " is-hidden"),
									children: /* @__PURE__ */ (0, z.jsx)(un, { store: e })
								})
							]
						})
					]
				})
			] }),
			/* @__PURE__ */ (0, z.jsx)(En, {
				store: e,
				onDockMeasure: a
			}),
			/* @__PURE__ */ (0, z.jsx)(er, {
				store: e,
				stageBridge: t
			}),
			/* @__PURE__ */ (0, z.jsx)(nr, { store: e }),
			/* @__PURE__ */ (0, z.jsx)(ir, { store: e }),
			/* @__PURE__ */ (0, z.jsx)(or, { store: e }),
			/* @__PURE__ */ (0, z.jsx)(sr, { store: e })
		]
	});
}
// factory/web/main.jsx
var lr = null;
function ur(e, { store: t, stageBridge: n }) {
	if (!e) throw Error("Mount-Container fehlt");
	if (lr) try {
		lr.unmount();
	} catch {}
	return e.innerHTML = "", lr = (0, v.createRoot)(e), lr.render(/* @__PURE__ */ (0, z.jsx)(cr, {
		store: t,
		stageBridge: n
	})), { unmount: () => {
		try {
			lr?.unmount();
		} catch {}
		lr = null;
	} };
}
export { cr as App, ur as mountL4App };
