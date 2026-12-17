import { Link, Navigate } from 'react-router-dom';
import '../styles/login.scss';
import { type FormEvent, useState } from 'react';
import { useAppSelector } from '../store/hooks';
import PasswordInput from '../components/PasswordInput';

export default function ForgotPasswordPage() {
    const username = useAppSelector((state) => state.auth.username);

    const [userName, setUserName] = useState('');
    const [verifiedUser, setVerifiedUser] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [userError, setUserError] = useState('');
    const [passError, setPassError] = useState('');
    const [notice, setNotice] = useState('');

    const checkUser = () => {
        const name = userName.trim();
        if (!name) {
            setUserError('Vui lòng nhập tên đăng nhập');
            return;
        }
        if (!/^[a-zA-Z0-9_]+$/.test(userName.trim())) {
            setUserError('Tên đăng nhập chỉ gồm chữ, số và dấu gạch dưới');
            return;
        }
        setUserError('');
        setNotice('');
        setVerifiedUser(name);
    };

    const confirmReset = () => {
        if (!newPassword) {
            setPassError('Vui lòng nhập mật khẩu mới');
            return;
        }
        if (newPassword !== confirmPassword) {
            setPassError('Mật khẩu nhập lại không khớp');
            return;
        }
        setPassError('');
        setNotice(
            `Tài khoản "${verifiedUser}" đã được gửi yêu cầu đổi mật khẩu (demo). Hệ thống sẽ thông báo sau. Lưu ý: mật khẩu cũ của bạn chưa được đổi.`
        );
        setNewPassword('');
        setConfirmPassword('');
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (verifiedUser) {
            confirmReset();
        } else {
            checkUser();
        }
    };

    if (username) return <Navigate to="/chat" replace />;

    const userInputClass = userError ? 'form-control inputLogin is-invalid' : 'form-control inputLogin';
    const passInputClass = passError ? 'form-control inputLogin is-invalid' : 'form-control inputLogin';

    return (
        <div className="login d-flex justify-content-center align-items-center vh-100">
            <form className="boxLogin" onSubmit={handleSubmit} noValidate>
                <h3 className="titleLogin">Quên mật khẩu</h3>

                <div className="mb-3">
                    <label className="lableLogin" htmlFor="userName">
                        Tên đăng nhập <span className="starLogin">*</span>
                    </label>
                    <input
                        id="userName"
                        type="text"
                        className={userInputClass}
                        value={userName}
                        autoComplete="username"
                        autoFocus
                        onChange={(e) => {
                            setUserName(e.target.value);
                            setVerifiedUser('');
                            setNewPassword('');
                            setConfirmPassword('');
                            setUserError('');
                            setPassError('');
                            setNotice('');
                        }}
                    />
                    {userError && <div className="errorLogin">{userError}</div>}
                </div>

                {verifiedUser && (
                    <>
                        <div className="mb-3">
                            <label className="lableLogin" htmlFor="newPassword">
                                Mật khẩu mới <span className="starLogin">*</span>
                            </label>
                            <PasswordInput
                                id="newPassword"
                                className={passInputClass}
                                value={newPassword}
                                autoComplete="new-password"
                                onChange={(e) => {
                                    setNewPassword(e.target.value);
                                    setPassError('');
                                }}
                            />
                        </div>

                        <div className="mb-3">
                            <label className="lableLogin" htmlFor="confirmNewPassword">
                                Nhập lại mật khẩu mới <span className="starLogin">*</span>
                            </label>
                            <PasswordInput
                                id="confirmNewPassword"
                                className={passInputClass}
                                value={confirmPassword}
                                autoComplete="new-password"
                                onChange={(e) => {
                                    setConfirmPassword(e.target.value);
                                    setPassError('');
                                }}
                            />
                            {passError && <div className="errorLogin">{passError}</div>}
                        </div>
                    </>
                )}

                <button type="submit" className="btn btn-primary bntLogin w-100">
                    {verifiedUser ? 'Xác nhận' : 'Tiếp tục'}
                </button>

                {notice && <div className="infoLogin">{notice}</div>}

                <div className="mt-3 text-center">
                    Quay về trang <Link to="/login">Đăng nhập</Link> hoặc <Link to="/register">Đăng ký</Link>
                </div>

                <div className="noteLogin">
                    <strong>Ghi chú:</strong> Tính năng này chỉ là bản demo. Do hạn chế của hệ thống,{' '}
                    <strong>mật khẩu cũ của bạn không được đổi</strong> khi bấm xác nhận.
                </div>
            </form>
        </div>
    );
}