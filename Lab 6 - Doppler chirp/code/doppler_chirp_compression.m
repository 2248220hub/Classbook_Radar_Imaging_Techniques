%% Exercise 2 - Doppler (azimuth) chirp compression
% Stripmap SAR, null squint. The signal of ONE range cell (already range compressed
% and range-migration corrected) is an azimuth chirp. We compress it with:
%   1) matched filter in the time domain        (minimum objective)
%   2) matched filter in the frequency domain
%   3) dechirping
% and we check that the along-track resolution is da/2.
clear all
close all
clc

%% 1) System parameters (from the text of the exercise)
H      = 5000;          % platform altitude [m]
psi    = 5*pi/180;      % grazing angle [rad]
lambda = 0.03;          % wavelength [m]
da     = 2;             % antenna length in azimuth [m]
V      = 120;           % platform speed [m/s]
PRF    = 1000;          % pulse repetition frequency [Hz]

%% 2) Derived quantities (theory)
R0      = H/sin(psi);           % closest approach distance [m]
theta_a = lambda/da;            % azimuth beamwidth [rad]
Ls      = R0*theta_a;           % synthetic aperture length [m]
Ta      = Ls/V;                 % illumination (synthetic aperture) time [s]
Ka      = 2*V^2/(lambda*R0);    % Doppler rate [Hz/s]
Bd      = 2*V/da;               % Doppler bandwidth [Hz]  (= Ka*Ta)
dx      = da/2;                 % expected along-track resolution [m]

fprintf('R0 = %.1f m\n', R0)
fprintf('Ls = %.1f m,  Ta = %.3f s\n', Ls, Ta)
fprintf('Ka = %.3f Hz/s,  Bd = %.1f Hz (Ka*Ta = %.1f Hz)\n', Ka, Bd, Ka*Ta)
fprintf('PRF / Bd = %.1f  (PRF > Bd: no Doppler aliasing)\n', PRF/Bd)
fprintf('Expected resolution: %.4f s in time, %.2f m along track\n', 1/Bd, dx)

%% 3) Load the raw signal given by the professor
[file, folder] = uigetfile('*.mat', 'Select the raw signal file');
if isequal(file, 0)
    % no file selected -> simulate the same kind of signal (target at t = 0)
    disp('No file selected: using a simulated signal')
    Nsim = 8192;
    t  = (-Nsim/2:Nsim/2-1)/PRF;
    R  = sqrt(R0^2 + (V*t).^2);                         % distance radar-target
    s  = exp(-1j*4*pi*R/lambda) .* (abs(V*t) <= Ls/2);  % azimuth chirp inside the beam
    s  = s + 0.1*(randn(size(t)) + 1j*randn(size(t)))/sqrt(2);   % some noise
else
    data  = load(fullfile(folder, file));   % struct with the variables in the file
    names = fieldnames(data);
    disp('Variables in the file:'), disp(names)
    s = double(data.(names{1}));            % take the first variable
    s = s(:).';                             % make it a row vector
end

N = length(s);
t = (-N/2:N/2-1)/PRF;                       % slow time axis [s], centred on 0
x = V*t;                                    % along-track position [m]

figure(1)
subplot(2,1,1)
plot(t, real(s))
xlabel('Slow time (s)'), ylabel('Re\{s\}')
title('Raw azimuth signal (real part)')
grid on
subplot(2,1,2)
plot(t, abs(s))
xlabel('Slow time (s)'), ylabel('|s|')
title('Amplitude: the target is inside the beam for Ta seconds')
grid on

%% 4) Look at the Doppler: phase, instantaneous frequency, spectrum
on  = abs(s) > 0.5*max(abs(s));             % samples where the target is illuminated
ph  = unwrap(angle(s(on)));
p   = polyfit(t(on), ph, 2);                % phase = pi*Ka*t^2 + ...
Ka_est = p(1)/pi;
fprintf('Doppler rate estimated from the data: %.3f Hz/s (theory -%.3f)\n', Ka_est, Ka)
sgn = sign(Ka_est);                         % sign of the chirp in the file (normally -1)

fd = diff(unwrap(angle(s)))*PRF/(2*pi);     % instantaneous Doppler frequency [Hz]

figure(2)
plot(t(2:end), fd, '.')
hold on
plot(t, sgn*Ka*t, 'r', 'LineWidth', 1.5)
xlabel('Slow time (s)'), ylabel('Doppler frequency (Hz)')
title('Instantaneous Doppler frequency: a straight line (azimuth chirp)')
legend('from the data', 'theory  sgn\cdotK_a t')
axis([t(1) t(end) -100 100])
grid on

S  = fftshift(fft(s));
fa = (-N/2:N/2-1)*PRF/N;                    % Doppler frequency axis [Hz]
figure(3)
plot(fa, 20*log10(abs(S)/max(abs(S))))
xlabel('Doppler frequency (Hz)'), ylabel('dB')
title('Spectrum of the raw signal: Doppler band B_d around 0 Hz')
axis([-PRF/2 PRF/2 -40 0])
grid on

%% 5) Reference chirp (what we expect from one target at t = 0)
M   = round(Ta/2*PRF);
tr  = (-M:M)/PRF;                           % reference lasts Ta, odd length
ref = exp(1j*pi*sgn*Ka*tr.^2);

figure(4)
plot(tr, real(ref))
xlabel('Slow time (s)'), ylabel('Re\{ref\}')
title('Reference azimuth chirp (duration T_a)')
grid on

%% 6) Matched filter in the TIME domain (minimum objective)
h   = conj(fliplr(ref));                    % impulse response h(t) = ref*(-t)
y_t = conv(s, h, 'same');                   % output aligned with t

%% 7) Matched filter in the FREQUENCY domain
L   = N + length(h) - 1;                    % zero padding to avoid circular wrap
Y   = fft(s, L) .* fft(h, L);               % product of spectra = convolution
y_full = ifft(Y);
y_f = y_full(M+1 : M+N);                    % keep the same samples as 'same'

fprintf('Time vs frequency matched filter: max difference = %.2e\n', max(abs(y_t - y_f))/max(abs(y_t)))

% step 6 and step 7 on the SAME graph (simple lines, different colours)
[~, kp] = max(abs(y_t));
xp = x(kp);                                 % position of the target (peak) [m]

figure(5)
subplot(2,1,1)
plot(x, abs(y_t)/max(abs(y_t)), 'b', 'LineWidth', 2.5)
hold on
plot(x, abs(y_f)/max(abs(y_f)), 'r--', 'LineWidth', 1.5)
xlabel('Along-track position x = V t (m)'), ylabel('Normalised amplitude')
title('Step 6 (time domain) vs Step 7 (frequency domain): the two lines overlap')
legend('Step 6: conv in time', 'Step 7: FFT product')
axis([xp-10 xp+10 0 1.05])
grid on
subplot(2,1,2)
plot(x, 20*log10(abs(y_t)/max(abs(y_t))), 'b', 'LineWidth', 2.5)
hold on
plot(x, 20*log10(abs(y_f)/max(abs(y_f))), 'r--', 'LineWidth', 1.5)
xlabel('Along-track position x = V t (m)'), ylabel('dB')
title('Same comparison in dB: main lobe and sidelobes identical')
legend('Step 6: conv in time', 'Step 7: FFT product')
axis([xp-10 xp+10 -40 1])
grid on

%% 8) Dechirping
d   = s .* exp(-1j*pi*sgn*Ka*t.^2);         % multiply by the conjugate chirp -> a tone
Nz  = 8*N;                                  % zero padding to sample the spectrum finely
D   = fftshift(fft(d, Nz));
fd2 = (-Nz/2:Nz/2-1)*PRF/Nz;                % frequency of the tone [Hz]
x_dech = -fd2/(sgn*Ka)*V;                   % tone frequency -> along-track position [m]

%% 9) Results and resolution
yt_dB = 20*log10(abs(y_t)/max(abs(y_t)));
yf_dB = 20*log10(abs(y_f)/max(abs(y_f)));
D_dB  = 20*log10(abs(D)/max(abs(D)));

% theoretical compressed signal (same formula of the range chirp, EX2)
tt   = linspace(-0.1, 0.1, 4001);
arg  = Ka*tt.*(Ta - abs(tt));
y_th = (Ta - abs(tt)) .* sin(pi*arg)./(pi*arg);
y_th(arg == 0) = Ta;
yth_dB = 20*log10(abs(y_th)/max(abs(y_th)));

fprintf('Target found at x = %.2f m (t = %.3f s)\n', xp, xp/V)

figure(6)
plot(x, yt_dB, 'b.-')
hold on
plot(x, yf_dB, 'ro')
plot(xp + V*tt, yth_dB, 'k')
plot(xp + [-10 10], [-3 -3], 'g--')
xlabel('Along-track position x = V t (m)'), ylabel('dB')
title('Compressed signal: matched filter')
legend('time domain', 'frequency domain', 'theory', '-3 dB')
axis([xp-10 xp+10 -40 1])
grid on

figure(7)
plot(x_dech, D_dB, 'm.-')
hold on
plot(xp + V*tt, yth_dB, 'k')
plot(xp + [-10 10], [-3 -3], 'g--')
xlabel('Along-track position x = -V f / K_a (m)'), ylabel('dB')
title('Compressed signal: dechirping')
legend('dechirping', 'theory', '-3 dB')
axis([xp-10 xp+10 -40 1])
grid on

% measured widths: interpolate |output| on a fine grid around the peak
% (-3 dB in amplitude = 10^(-3/20) = 0.708,  -4 dB = 10^(-4/20) = 0.631)
[~, k0] = max(abs(y_t));
xi = x(k0) + linspace(-5, 5, 20001);
a  = interp1(x, abs(y_t)/max(abs(y_t)), xi);
w3_mf = max(xi(a >= 0.708)) - min(xi(a >= 0.708));
w4_mf = max(xi(a >= 0.631)) - min(xi(a >= 0.631));

[xs, ord] = sort(x_dech);                   % x axis of dechirping (sorted)
Ds = abs(D(ord))/max(abs(D));
[~, k0] = max(Ds);
xi = xs(k0) + linspace(-5, 5, 20001);
a  = interp1(xs, Ds, xi);
w3_de = max(xi(a >= 0.708)) - min(xi(a >= 0.708));

fprintf('\nAlong-track resolution\n')
fprintf('  theory   : da/2 = %.2f m  (-3 dB width of sinc = 0.886*da/2 = %.2f m)\n', dx, 0.886*dx)
fprintf('  MF time  : -3 dB width = %.2f m,  -4 dB width = %.2f m\n', w3_mf, w4_mf)
fprintf('  dechirp  : -3 dB width = %.2f m\n', w3_de)
