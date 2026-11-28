%% Exercise 1 (Ex3 slides) - Interpolation and oversampling
% Part A: spectrum interpolation  -> zero padding in TIME
% Part B: signal interpolation    -> zero padding in FREQUENCY
% Part C: image interpolation     -> zero padding of the 2-D spectrum (COSMO-SkyMed ship)
clear all
close all
clc

%% ================= PART A: spectrum interpolation =================
tau = 1e-6;              % pulse duration [s]
N   = 100;               % number of samples
Tc  = tau/N;             % sampling interval [s]  (10 ns)
Fc  = 1/Tc;              % sampling frequency [Hz] (100 MHz)
t   = (0:N-1)*Tc;        % time axis

c = ones(1,N);           % rectangular pulse: all samples = 1

figure(1)
plot(t*1e6, c, 'b.-')
xlabel('Time (microsec)')
ylabel('Signal amplitude')
title('Rectangular pulse, N = 100 samples')
axis([0 1 0 2])
grid on

% spectrum with the N original samples
C = fftshift(fft(c));
f = [-Fc/2 : Fc/N : Fc/2-Fc/N];          % frequency axis, spacing Fc/N = 1 MHz

% zero padding: add N1-N zeros after the signal
N1 = 1000;
c1 = [c zeros(1,N1-N)];
C1 = fftshift(fft(c1));
f1 = [-Fc/2 : Fc/N1 : Fc/2-Fc/N1];       % spacing Fc/N1 = 0.1 MHz

% theoretical spectrum of a rectangle of length tau:  |sinc(f*tau)|
f_th = linspace(-Fc/2, Fc/2, 20001);
x    = pi*f_th*tau;
C_th = abs(sin(x)./x);
C_th(x == 0) = 1;

figure(2)
subplot(2,1,1)
plot(f*1e-6, abs(C)/max(abs(C)), 'b.-')
hold on
plot(f1*1e-6, abs(C1)/max(abs(C1)), 'ro-')
xlabel('Frequency (MHz)')
ylabel('Spectrum')
title('Full band: -Fc/2 ... Fc/2')
legend('N = 100', 'N1 = 1000 (zero padding)')
axis([-50 50 0 1.1])
grid on

subplot(2,1,2)
plot(f*1e-6, abs(C)/max(abs(C)), 'b.-')
hold on
plot(f1*1e-6, abs(C1)/max(abs(C1)), 'ro-')
plot(f_th*1e-6, C_th, 'k')
xlabel('Frequency (MHz)')
ylabel('Spectrum')
title('Zoom: the sinc appears only with zero padding')
legend('N = 100', 'N1 = 1000', 'theory |sinc(f \tau)|')
axis([-5 5 0 1.1])
grid on

%% ================= PART B: signal interpolation =================
% a sinc pulse (like a compressed radar echo) sampled just above Nyquist
B   = 10e6;              % signal bandwidth [Hz]
Fs  = 12.5e6;            % sampling frequency [Hz] = 1.25 B
Ts  = 1/Fs;
M   = 64;                % number of samples
tm  = (-M/2:M/2-1)*Ts;   % time axis
t0  = 0.4*Ts;            % true peak position: between two samples!

x = B*(tm - t0);
g = sin(pi*x)./(pi*x);
g(x == 0) = 1;

% go to frequency, add zeros on BOTH sides (spectrum is centred by fftshift)
overs = 8;
M1 = overs*M;
G  = fftshift(fft(g));
G1 = [zeros(1,(M1-M)/2) G zeros(1,(M1-M)/2)];
g1 = overs*ifft(ifftshift(G1));          % factor overs: ifft divides by M1, not M
t1 = (-M1/2:M1/2-1)*Ts/overs;            % new time axis, spacing Ts/overs

% true continuous signal for comparison
tt = linspace(tm(1), tm(end), 5000);
xx = B*(tt - t0);
g_true = sin(pi*xx)./(pi*xx);
g_true(xx == 0) = 1;

figure(3)
plot(tt*1e6, g_true, 'k')
hold on
plot(tm*1e6, real(g), 'bo')
plot(t1*1e6, real(g1), 'r.-')
xlabel('Time (microsec)')
ylabel('Amplitude')
title('Signal interpolation by zero padding in frequency (x8)')
legend('true signal', 'original samples', 'interpolated')
axis([-0.6 0.6 -0.3 1.1])
grid on

fprintf('Part B: peak of original samples = %.3f, after interpolation = %.3f (true = 1)\n', ...
        max(real(g)), max(real(g1)))

%% ================= PART C: image interpolation =================
if exist('naveCosmo.mat', 'file')
    load naveCosmo                       % loads the complex SAR image I
else
    % no data file: build a test image with the same size and the same kind of spectrum
    disp('naveCosmo.mat not found -> using a simulated ship image')
    n_r = 350;  n_c = 120;
    scene = 0.02*(randn(n_r,n_c) + 1j*randn(n_r,n_c));          % sea
    for k = 1:150                                               % ship = bright points
        a  = 2*pi*rand;
        rr = round(175 + 125*cos(a)*rand);
        cc = round(60 + 11*sin(a)*rand);
        scene(rr,cc) = scene(rr,cc) + (1 + 4*rand)*exp(1j*2*pi*rand);
    end
    mask_r = ones(n_r,1);  mask_r(116:235) = 0;   % range band (gap in the middle)
    mask_a = zeros(1,n_c); mask_a(1:97)    = 1;   % azimuth band NOT centred (Doppler centroid)
    I = ifft2(fft2(scene) .* (mask_r*mask_a));
    I = I + 2e-4*(randn(n_r,n_c) + 1j*randn(n_r,n_c));        % small receiver noise
end

[n_righe, n_colonne] = size(I);
range_spacing   = 0.3243;                % [m] pixel spacing in slant range
azimuth_spacing = 0.7018;                % [m] pixel spacing in azimuth
range   = [-n_righe/2:n_righe/2-1]*range_spacing;
azimuth = [-n_colonne/2:n_colonne/2-1]*azimuth_spacing;

figure(4)
imagesc(azimuth, range, 20*log10(abs(I)/max(max(abs(I)))))
xlabel('Azimuth (m)')
ylabel('Slant range (m)')
title('Original image (dB)')
caxis([-40 0])
colorbar

% range spectrum (FFT along columns = along range)
I_fr = fft(I, [], 1);
figure(5)
imagesc(20*log10(abs(I_fr)/max(max(abs(I_fr)))))
xlabel('Azimuth sample')
ylabel('Range frequency sample')
title('Range spectrum')
caxis([-40 0])

media_fr = mean(abs(I_fr').^2);          % average power for each range frequency
figure(6)
plot(10*log10(media_fr/max(media_fr)))
xlabel('Range frequency sample')
ylabel('dB')
title('Mean range spectrum: empty band in the middle')
grid on

% azimuth spectrum (FFT along rows = along azimuth)
I_fa = fft(I, [], 2);
figure(7)
imagesc(20*log10(abs(I_fa)/max(max(abs(I_fa)))))
xlabel('Azimuth frequency sample')
ylabel('Range sample')
title('Azimuth spectrum')
caxis([-40 0])

media_fa = mean(abs(I_fa).^2);           % average power for each azimuth frequency
figure(8)
plot(10*log10(media_fa/max(media_fa)))
xlabel('Azimuth frequency sample')
ylabel('dB')
title('Mean azimuth spectrum: band not centred (Doppler centroid)')
grid on

% centre of the occupied azimuth band
centro = round((max(find(media_fa > 0.1*max(media_fa))) + min(find(media_fa > 0.1*max(media_fa))))/2);

% 2-D spectrum, then move the azimuth band so that the empty part is in the middle
I_fr_fa = fft(I_fr, [], 2);
I_fr_fa = [I_fr_fa(:,centro+1:n_colonne) I_fr_fa(:,1:centro)];
figure(9)
imagesc(20*log10(abs(I_fr_fa)/max(max(abs(I_fr_fa)))))
xlabel('Azimuth frequency sample')
ylabel('Range frequency sample')
title('2-D spectrum after azimuth band shift')
caxis([-40 0])

% insert zeros in the middle of both frequency axes
overs = 4;
I_fr_fa_over = [I_fr_fa(1:n_righe/2,:); zeros((overs-1)*n_righe,n_colonne); I_fr_fa(n_righe/2+1:n_righe,:)];
I_fr_fa_over = [I_fr_fa_over(:,1:n_colonne/2) zeros(n_righe*overs,(overs-1)*n_colonne) I_fr_fa_over(:,n_colonne/2+1:n_colonne)];

% back to the image domain
I_fr_over = ifft(I_fr_fa_over, [], 2);
I_over    = (overs^2)*ifft(I_fr_over, [], 1);

range_overs   = [-n_righe*overs/2:n_righe*overs/2-1]*range_spacing/overs;
azimuth_overs = [-n_colonne*overs/2:n_colonne*overs/2-1]*azimuth_spacing/overs;

figure(10)
imagesc(azimuth_overs, range_overs, 20*log10(abs(I_over)/max(max(abs(I_over)))))
xlabel('Azimuth (m)')
ylabel('Slant range (m)')
title('Oversampled image x4 (dB)')
caxis([-40 0])
colorbar

% cuts through the brightest pixel: original (blue) vs oversampled (red)
[i, j] = find(abs(I) == max(max(abs(I))));
i_overs = (i-1)*overs + 1;
j_overs = (j-1)*overs + 1;

figure(11)
plot(azimuth, 20*log10(abs(I(i,:))), 'b.-')
hold on
plot(azimuth_overs, 20*log10(abs(I_over(i_overs,:))), 'ro-')
xlabel('Azimuth (m)')
ylabel('dB')
title('Azimuth cut through the brightest pixel')
legend('original', 'oversampled x4')
grid on

figure(12)
plot(range, 20*log10(abs(I(:,j))), 'b.-')
hold on
plot(range_overs, 20*log10(abs(I_over(:,j_overs))), 'ro-')
xlabel('Slant range (m)')
ylabel('dB')
title('Range cut through the brightest pixel')
legend('original', 'oversampled x4')
grid on

% check: the original pixels are still there inside the oversampled image (magnitude)
fprintf('Part C: image %d x %d -> %d x %d, centro = %d\n', n_righe, n_colonne, size(I_over,1), size(I_over,2), centro)
fprintf('Part C: max |original - oversampled at original positions| = %.2e (relative)\n', ...
        max(max(abs(abs(I_over(1:overs:end,1:overs:end)) - abs(I)))) / max(abs(I(:))))
